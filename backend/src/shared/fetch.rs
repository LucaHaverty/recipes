//! Downloading pages and photos from addresses the user gives. The server can reach things on the
//! home network that the rest of the internet cannot, so only public addresses are allowed.
use std::{
    net::{IpAddr, Ipv4Addr, Ipv6Addr, SocketAddr},
    sync::Arc,
    time::Duration,
};

use reqwest::{
    Client, Url,
    dns::{Addrs, Name, Resolve, Resolving},
    redirect::Policy,
};

use super::error::{ApiError, ApiResult};

const USER_AGENT: &str = "Mozilla/5.0 (compatible; RecipeImporter/1.0)";

/// Reads at most `limit` bytes.
pub async fn fetch(address: &str, limit: usize) -> ApiResult<Vec<u8>> {
    let url = Url::parse(address).map_err(|_| refuse("That is not a web address"))?;
    if !allowed(&url) {
        return Err(refuse("Only public web addresses can be imported"));
    }
    let client = client().map_err(anyhow::Error::from)?;
    let failed = |e: reqwest::Error| {
        tracing::info!("could not fetch: {e:?}");
        refuse("That page could not be opened")
    };
    let mut response = client.get(url).send().await.map_err(failed)?;
    if !response.status().is_success() {
        return Err(refuse(&format!(
            "That site refused to share the page ({})",
            response.status().as_u16()
        )));
    }
    let mut bytes = Vec::new();
    while let Some(chunk) = response.chunk().await.map_err(failed)? {
        if bytes.len() + chunk.len() > limit {
            return Err(refuse("That page is too large"));
        }
        bytes.extend_from_slice(&chunk);
    }
    Ok(bytes)
}

fn refuse(message: &str) -> ApiError {
    ApiError::Invalid(message.to_owned())
}

fn client() -> reqwest::Result<Client> {
    Client::builder()
        .user_agent(USER_AGENT)
        .timeout(Duration::from_secs(20))
        .no_proxy()
        .dns_resolver(Arc::new(PublicOnly))
        .redirect(Policy::custom(|attempt| {
            if attempt.previous().len() > 5 || !allowed(attempt.url()) {
                attempt.error("redirect refused")
            } else {
                attempt.follow()
            }
        }))
        .build()
}

/// Names are checked when they are looked up. Addresses written as numbers never are, so they are
/// checked here.
fn allowed(url: &Url) -> bool {
    let host = match url.host() {
        Some(url::Host::Domain(_)) => true,
        Some(url::Host::Ipv4(ip)) => is_public(ip.into()),
        Some(url::Host::Ipv6(ip)) => is_public(ip.into()),
        None => false,
    };
    host && matches!(url.scheme(), "http" | "https") && url.port().is_none()
}

/// Drops private answers at the moment of connecting, so a name cannot pass a check and then
/// point somewhere else.
struct PublicOnly;

impl Resolve for PublicOnly {
    fn resolve(&self, name: Name) -> Resolving {
        Box::pin(async move {
            let found: Vec<SocketAddr> = tokio::net::lookup_host((name.as_str(), 0))
                .await?
                .filter(|address| is_public(address.ip()))
                .collect();
            if found.is_empty() {
                return Err("no public address".into());
            }
            Ok(Box::new(found.into_iter()) as Addrs)
        })
    }
}

fn is_public(ip: IpAddr) -> bool {
    match ip {
        IpAddr::V4(ip) => is_public_v4(ip),
        IpAddr::V6(ip) => is_public_v6(ip),
    }
}

fn is_public_v4(ip: Ipv4Addr) -> bool {
    let [a, b, c, _] = ip.octets();
    !(ip.is_private()
        || ip.is_loopback()
        || ip.is_link_local()
        || ip.is_documentation()
        || a == 0
        || a >= 224
        || (a == 100 && (64..128).contains(&b))
        || (a == 192 && b == 0 && c == 0)
        || (a == 198 && (b == 18 || b == 19)))
}

fn is_public_v6(ip: Ipv6Addr) -> bool {
    let [a, b, ..] = ip.segments();
    // Only ordinary addresses, and none of the ranges inside them that wrap an IPv4 address.
    (a & 0xe000) == 0x2000 && a != 0x2002 && !(a == 0x2001 && (b == 0 || b == 0x0db8))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_public_addresses_are_allowed() {
        let ok = |url: &str| allowed(&Url::parse(url).unwrap());
        assert!(ok("https://example.com/recipe"));
        assert!(ok("http://93.184.215.14/"));
        assert!(ok("https://[2606:2800:21f:cb07:6820:80da:af6b:8b2c]/"));
        for bad in [
            "http://127.0.0.1/",
            "http://2130706433/",
            "http://0x7f.1/",
            "http://0.0.0.0/",
            "http://10.1.2.3/",
            "http://172.20.0.2/",
            "http://192.168.0.1/",
            "http://169.254.169.254/latest/meta-data",
            "http://100.64.0.1/",
            "http://[::1]/",
            "http://[::ffff:127.0.0.1]/",
            "http://[fd00::1]/",
            "http://[fe80::1]/",
            "http://[2002:7f00:1::]/",
            "http://example.com:5432/",
            "file:///etc/passwd",
            "ftp://example.com/",
        ] {
            assert!(!ok(bad), "{bad}");
        }
    }

    #[tokio::test]
    async fn names_that_lead_home_are_refused() {
        let error = fetch("http://localhost/", 1000).await.unwrap_err();
        assert_eq!(error.to_string(), "That page could not be opened");
    }
}

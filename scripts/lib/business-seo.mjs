import assert from "node:assert/strict";

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const clean = s => typeof s === "string" && !/lorem ipsum|consectetur adipiscing|\[trống\]|@example\.(com|org|net)$/i.test(s) ? s.trim() : "";
const areas = text => [...new Set(clean(text).split(";").map(s => s.trim()).filter(Boolean))];
const https = text => {
    const url = URL.parse(clean(text));
    return url?.protocol === "https:" && !url.username && !url.password ? url : undefined;
};

export function businessSeo({ site, wholesale, settings, routes, images, origin, defaults }) {
    const name = settings.organization;
    const value = key => clean(site["site_business_" + key]);
    const absolute = path => new URL(path, origin).href;
    const context = "https://schema.org";
    const channels = site.site_business_channels ?? defaults.site_business_channels.default;
    const lines = [site.site_address_1, site.site_address_2, site.site_address_3].map(clean).filter(Boolean);
    const street = value("street"), city = value("locality"), region = value("region"), country = value("country").toUpperCase();
    const postal = value("postal");
    let address;
    if (street && city && region && /^[A-Z]{2}$/.test(country)) {
        address = { streetAddress: street, addressLocality: city, addressRegion: region, postalCode: postal || undefined, addressCountry: country };
        lines.splice(0, lines.length, street, city, [region, postal].filter(Boolean).join(" "), country);
    } else if (lines.length) {
        address = lines.join(", ") === defaults.site_address_1.default ? defaults.site_address_1.postalAddress : { streetAddress: lines.join(", ") };
    }
    const addressText = lines.join(", ");
    const place = value("place_id");
    const map = https(value("map"));
    const search = new URL("https://www.google.com/maps/search/");
    search.searchParams.set("api", "1");
    search.searchParams.set("query", addressText);
    if (place) search.searchParams.set("query_place_id", place);
    const mapUrl = map && /^(?:(?:www\.|maps\.)?google\.com(?:\.vn)?|maps\.app\.goo\.gl|goo\.gl)$/.test(map.hostname) ? map.href : search.href;
    const schedule = days.flatMap((day, i) => {
        const time = value("hours_" + (i + 1));
        return time && channels.includes("store") ? [{ day, time, label: defaults["site_business_hours_" + (i + 1)].label }] : [];
    });
    const methods = channels.map(key => defaults.site_business_channels.choices[key]).filter(Boolean);
    const result = { addressText, mapUrl: addressText ? mapUrl : "", services: [], schedule, methods,
        area: value("area"), customServices: Boolean(site.site_business_services?.length) };
    if (!name) return result;

    const phone = clean(site.site_phone).replace(/[ .()-]/g, "");
    const telephone = /^0\d{9}$/.test(phone) && address?.addressCountry === "VN" ? "+84" + phone.slice(1) : phone || undefined;
    const email = clean(site.site_email) || undefined;
    const profiles = [...new Set([...(settings.sameAs ?? []), site.site_facebook_url, site.site_zalo_url]
        .map(https).filter(url => url && url.origin !== origin && !/(^|\.)example\.(com|net|org)$/.test(url.hostname)).map(url => url.href))];
    const area = areas(value("area"));
    const common = { name, telephone, email, address: address && { "@type": "PostalAddress", ...address },
        areaServed: area.length ? area : undefined, sameAs: profiles.length ? profiles : undefined };
    const orgId = absolute("/#organization");
    const provider = { "@id": orgId };
    const storeId = absolute("/lien-he/#store");
    const logo = absolute(settings.logo || images.siteImages?.site_image_logo || "/images/brand/lavuon-wordmark.svg");
    result.organization = {
        "@context": context, "@type": "Organization", "@id": orgId, url: absolute("/"), ...common, logo,
        legalName: value("legal_name") || undefined,
        alternateName: site.site_short_name && site.site_short_name !== name ? site.site_short_name : undefined,
        description: routes["/"]?.description || site.site_description,
        contactPoint: (telephone || email) ? { "@type": "ContactPoint", contactType: "customer service", telephone, email, url: absolute("/lien-he/") } : undefined,
    };
    if (address && channels.includes("store")) {
        const latitude = value("latitude"), longitude = value("longitude");
        const geo = latitude && longitude && Math.abs(Number(latitude)) <= 90 && Math.abs(Number(longitude)) <= 180
            ? { "@type": "GeoCoordinates", latitude: Number(latitude), longitude: Number(longitude) } : undefined;
        const hours = schedule.flatMap(({ day, time }) => time.split(",").flatMap(range => {
            const [opens, closes] = range.trim().split("-");
            if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(opens) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(closes) || opens === closes) return [];
            return [{ "@type": "OpeningHoursSpecification", dayOfWeek: context + "/" + day, opens, closes }];
        }));
        const photo = images.contactImages?.contact_image_intro;
        result.store = {
            "@context": context, "@type": "Store", "@id": storeId, url: absolute("/lien-he/"), ...common,
            parentOrganization: provider, logo, image: photo ? absolute(photo) : undefined, hasMap: mapUrl, geo,
            priceRange: value("price") || undefined, openingHoursSpecification: hours.length ? hours : undefined,
        };
    }
    const path = "/cung-cap/";
    const fallback = { name: [wholesale.wholesale_title_1, wholesale.wholesale_title_2].filter(Boolean).join(" "), description: routes[path]?.description };
    const rows = site.site_business_services?.length ? site.site_business_services : [fallback];
    for (const row of rows) {
        const title = clean(row.name), description = clean(row.description);
        if (!title || !description) continue;
        const url = row.url ? https(row.url) : new URL(path, origin);
        assert(url?.origin === origin, "Service URL must belong to the storefront");
        const id = absolute(path + "#service-" + encodeURIComponent(title));
        assert(!result.services.some(s => s["@id"] === id), "Duplicate service name");
        const locations = areas(row.area);
        const offer = /^[1-9]\d{0,11}$/.test(row.price) ? { "@type": "Offer", price: Number(row.price), priceCurrency: "VND", url: url.href } : undefined;
        result.services.push({
            "@context": context, "@type": "Service", "@id": id, name: title, serviceType: title,
            description: methods.length ? description + " " + methods.join(", ") + "." : description,
            url: url.href, mainEntityOfPage: { "@id": absolute(path) }, provider,
            areaServed: locations.length ? locations : common.areaServed, offers: offer,
            availableChannel: [
                { "@type": "ServiceChannel", serviceUrl: absolute("/lien-he/?chu-de=ban-si&bao-gia=1#footer-consultation-title") },
                ...(result.store ? [{ "@type": "ServiceChannel", serviceLocation: { "@id": storeId } }] : []),
            ],
        });
    }
    return result;
}

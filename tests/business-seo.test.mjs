import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { businessSeo } from "../scripts/lib/business-seo.mjs";

const defaults = JSON.parse(readFileSync("wordpress/page-fields.json", "utf8")).site.fields;
const fixture = (overrides = {}) => businessSeo({
    site: {
        site_address_1: defaults.site_address_1.default, site_address_2: "123 Lorem Ipsum",
        site_email: "lorem@example.com", site_facebook_url: "#", site_phone: "0356597539", ...overrides,
    },
    defaults, settings: { organization: "Vườn" }, images: {}, origin: "https://lavuon.cafe",
    wholesale: { wholesale_title_1: "Cà phê", wholesale_title_2: "cho quán" },
    routes: { "/cung-cap/": { description: "Bán sỉ" } },
});

test("legacy storefront data yields one real business without sample details", () => {
    const { organization, store, services } = fixture();
    assert.equal(organization.telephone, "+84356597539");
    assert.equal(store.address.addressLocality, "Lâm Hà");
    assert.equal(store.parentOrganization["@id"], organization["@id"]);
    assert.equal(services[0].provider["@id"], organization["@id"]);
    assert.equal(services[0].name, "Cà phê cho quán");
    assert.equal(services[0].availableChannel[1].serviceLocation["@id"], store["@id"]);
    assert.doesNotMatch(JSON.stringify({ organization, store, services }), /example.com|Lorem|openingHours|priceRange|areaServed|sameAs|GeoCoordinates/);
});

test("admin changes address, hours, service price and location without route edits", () => {
    const data = fixture({
        site_business_street: "123 Test", site_business_locality: "Town", site_business_region: "City",
        site_business_country: "vn", site_business_hours_1: "07:00-12:00, 13:30-18:00",
        site_business_place_id: "abc123", site_business_latitude: "11.12345", site_business_longitude: "108.12345",
        site_business_area: "A; B; A", site_business_services: [{ name: "Sample", description: "Test.", price: "123000", area: "Town" }],
    });
    assert.equal(data.store.geo.latitude, 11.12345);
    assert.equal(data.store.openingHoursSpecification.length, 2);
    assert.equal(data.store.openingHoursSpecification[1].opens, "13:30");
    assert.deepEqual(data.organization.areaServed, ["A", "B"]);
    assert.equal(new URL(data.mapUrl).searchParams.get("query_place_id"), "abc123");
    assert.equal(data.services[0].offers.price, 123000);
    assert.deepEqual(data.services[0].areaServed, ["Town"]);
    assert.doesNotMatch(JSON.stringify(data), /Lâm Hà/);
});

test("ignore invalid coordinates, placeholder hours and unsafe URLs", () => {
    const data = fixture({ site_business_hours_1: "25:00-26:00", site_business_latitude: "91", site_business_longitude: "0",
        site_business_map: "https://untrusted.example/" });
    assert.equal(data.store.geo, undefined);
    assert.equal(data.store.openingHoursSpecification, undefined);
    assert.equal(new URL(data.mapUrl).hostname, "www.google.com");
    assert.throws(() => fixture({ site_business_services: [{ name: "X", description: "Test", url: "https://elsewhere.example" }] }));
    assert.equal(fixture({ site_business_channels: ["delivery"] }).store, undefined);
});

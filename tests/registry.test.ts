import { describe, expect, test } from "bun:test";
import {
  coreKits,
  createCoreConfigTemplate,
  getCoreKit,
  mtproto,
  supportedCoreKinds,
  validateCoreConfig,
  wireguard,
  xray
} from "@pasarguard/core-kit";

describe("core registry", () => {
  test("exposes stable supported core kinds", () => {
    expect(supportedCoreKinds).toEqual(["xray", "wg", "mtproto"]);
    expect(coreKits.xray.kind).toBe("xray");
    expect(coreKits.wg.kind).toBe("wg");
    expect(coreKits.mtproto.kind).toBe("mtproto");
    expect(getCoreKit("xray").label).toBe("Xray");
    expect(getCoreKit("wg").label).toBe("WireGuard");
    expect(getCoreKit("mtproto").label).toBe("MTProto");
  });

  test("creates the MTProto template, which asks for a real TLS domain", () => {
    const template = createCoreConfigTemplate("mtproto");
    expect(template.kind).toBe("mtproto");

    const parsed = JSON.parse(template.configJson) as {
      inbound_tag?: string;
      general?: { modes?: Record<string, boolean> };
      censorship?: { tls_domain?: string };
    };
    expect(parsed.inbound_tag).toBe("mtproto");
    expect(parsed.general?.modes).toEqual({ classic: false, secure: false, tls: true });
    expect(parsed.censorship?.tls_domain).toBe(mtproto.TLS_DOMAIN_PLACEHOLDER);

    const result = validateCoreConfig("mtproto", template.configJson);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues).toEqual([
        expect.objectContaining({ code: "TELEMT_TLS_DOMAIN_PLACEHOLDER", path: "/censorship/tls_domain", severity: "error" })
      ]);
    }

    const fixed = { ...parsed, censorship: { tls_domain: "www.example.org" } };
    expect(validateCoreConfig("mtproto", JSON.stringify(fixed)).ok).toBe(true);
  });

  test("delegates MTProto validation failures with every issue", () => {
    const result = validateCoreConfig("mtproto", {
      inbound_tag: "a,b",
      server: { port: 0 },
      access: { users: {} },
      censorship: { tls_domain: "www.example.org" }
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.map((issue) => issue.path)).toEqual(["/inbound_tag", "/access/users", "/server/port"]);
      expect(result.issues.every((issue) => issue.code.startsWith("TELEMT_"))).toBe(true);
    }
    expect(validateCoreConfig("mtproto", "{not json").ok).toBe(false);
  });

  test("creates and validates default Xray JSON through the facade", () => {
    const template = createCoreConfigTemplate("xray");
    expect(template.kind).toBe("xray");

    const parsed = JSON.parse(template.configJson) as { inbounds?: unknown[]; outbounds?: unknown[] };
    expect(Array.isArray(parsed.inbounds)).toBe(true);
    expect(Array.isArray(parsed.outbounds)).toBe(true);

    const result = validateCoreConfig("xray", template.configJson);
    expect(result.ok).toBe(true);
  });

  test("creates and validates default WireGuard JSON through the facade", () => {
    const template = createCoreConfigTemplate("wg");
    expect(template.kind).toBe("wg");
    expect(template.generated?.wireGuardKeyPair).toBeTruthy();

    const parsed = JSON.parse(template.configJson) as { interface_name?: string; private_key?: string };
    expect(parsed.interface_name).toBe("wg0");
    expect(typeof parsed.private_key).toBe("string");

    const result = validateCoreConfig("wg", template.configJson);
    expect(result.ok).toBe(true);
  });

  test("normalizes JSON parse failures", () => {
    const result = validateCoreConfig("wg", "{not json");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues[0]?.code).toBe("CORE_KIT_INVALID_JSON");
    }
  });

  test("delegates Xray validation failures", () => {
    const result = validateCoreConfig("xray", []);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues[0]?.code).toBe("XCK_XRAY_STRICT_EXPECTED_OBJECT");
    }
  });

  test("delegates WireGuard validation failures", () => {
    const result = validateCoreConfig("wg", {
      interface_name: "wg0",
      private_key: "bad",
      listen_port: 51820,
      address: ["10.0.0.1/8"]
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.length).toBeGreaterThan(0);
      expect(result.issues[0]?.code).toMatch(/^WG_/);
    }
  });

  test("re-exports underlying browser-safe namespaces", () => {
    expect(typeof xray.createDefaultXrayCoreConfigJson).toBe("function");
    expect(typeof wireguard.generateWireGuardKeyPair).toBe("function");
    expect(typeof mtproto.generateMtprotoSecret).toBe("function");
  });
});


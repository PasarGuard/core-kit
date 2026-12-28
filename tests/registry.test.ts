import { describe, expect, test } from "bun:test";
import {
  coreKits,
  createCoreConfigTemplate,
  getCoreKit,
  mtproto,
  singbox,
  supportedCoreKinds,
  validateCoreConfig,
  wireguard,
  xray
} from "@pasarguard/core-kit";

describe("core registry", () => {
  test("exposes stable supported core kinds", () => {
    expect(supportedCoreKinds).toEqual(["xray", "wg", "mtproto", "singbox"]);
    expect(coreKits.xray.kind).toBe("xray");
    expect(coreKits.wg.kind).toBe("wg");
    expect(coreKits.mtproto.kind).toBe("mtproto");
    expect(coreKits.singbox.kind).toBe("singbox");
    expect(getCoreKit("xray").label).toBe("Xray");
    expect(getCoreKit("wg").label).toBe("WireGuard");
    expect(getCoreKit("mtproto").label).toBe("MTProto");
    expect(getCoreKit("singbox").label).toBe("sing-box");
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

  test("creates and validates default sing-box JSON through the facade", () => {
    const template = createCoreConfigTemplate("singbox");
    expect(template.kind).toBe("singbox");

    const parsed = JSON.parse(template.configJson) as { inbounds?: { type?: string; tag?: string }[] };
    expect(parsed.inbounds).toHaveLength(1);
    expect(parsed.inbounds?.[0]).toMatchObject({ type: "vless", flow: "xtls-rprx-vision" });

    for (const singboxVersion of [undefined, "1.14.10", "1.14.11"]) {
      expect(validateCoreConfig("singbox", template.configJson, { singboxVersion })).toEqual({ ok: true, config: parsed, issues: [] });
    }
    expect(createCoreConfigTemplate("singbox").configJson).not.toBe(template.configJson);
  });

  test("delegates sing-box validation failures by the rules of a node", () => {
    const result = validateCoreConfig("singbox", { inbounds: [{ type: "mixed", listen_port: "1080" }] });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.map((issue) => issue.path)).toEqual(expect.arrayContaining(["/inbounds/0/listen_port", "/inbounds/0/tag"]));
      expect(result.issues.every((issue) => issue.code.startsWith("SBK_"))).toBe(true);
    }
    expect(validateCoreConfig("singbox", []).ok).toBe(false);
    expect(validateCoreConfig("singbox", "{not json").issues[0]?.code).toBe("CORE_KIT_INVALID_JSON");
  });

  test("lets excluded sing-box inbounds have their own users", () => {
    const config = {
      inbounds: [{ type: "vless", tag: "mine", listen: "::", listen_port: 1443, users: [{ uuid: "b831381d-6324-4d53-ad4f-8cda48b30811" }] }],
      outbounds: [{ type: "direct", tag: "direct" }]
    };
    expect(validateCoreConfig("singbox", config).ok).toBe(false);
    expect(validateCoreConfig("singbox", config, { singboxExcludedInbounds: ["mine"] }).ok).toBe(true);
  });

  test("keeps sing-box warnings of a config that can be used", () => {
    const config = {
      inbounds: [{ type: "mixed", tag: "in", listen: "::", listen_port: 1080 }],
      outbounds: [{ type: "direct", tag: "direct" }],
      route: { rules: [{ inbound: "gone", action: "sniff" }] }
    };
    const result = validateCoreConfig("singbox", config);
    expect(result.ok).toBe(true);
    expect(result.issues).toEqual([expect.objectContaining({ severity: "warning", path: expect.stringMatching(/^\/route\/rules\/0\/inbound/) })]);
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
    expect(typeof singbox.createDefaultSingboxConfig).toBe("function");
  });
});


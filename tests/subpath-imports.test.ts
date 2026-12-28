import { describe, expect, test } from "bun:test";

describe("package subpaths", () => {
  test("loads root and subpath exports", async () => {
    const root = await import("@pasarguard/core-kit");
    const xray = await import("@pasarguard/core-kit/xray");
    const xrayGenerators = await import("@pasarguard/core-kit/xray/generators");
    const wireguard = await import("@pasarguard/core-kit/wireguard");
    const mtproto = await import("@pasarguard/core-kit/mtproto");
    const singbox = await import("@pasarguard/core-kit/singbox");
    const singboxGenerators = await import("@pasarguard/core-kit/singbox/generators");

    expect(typeof root.createCoreConfigTemplate).toBe("function");
    expect(typeof xray.validateStrictXrayConfig).toBe("function");
    expect(typeof xrayGenerators.createDefaultXrayCoreConfigJson).toBe("function");
    expect(typeof wireguard.generateWireGuardKeyPair).toBe("function");
    expect(typeof mtproto.validateTelemtCoreConfig).toBe("function");
    expect(typeof mtproto.buildMtprotoProxyLink).toBe("function");
    expect(typeof singbox.validateSingboxConfig).toBe("function");
    expect(typeof singbox.getInboundFormMetadata).toBe("function");
    expect(typeof singboxGenerators.generateRealityKeyPair).toBe("function");
  });
});


export type CoreKind = "xray" | "wg" | "mtproto" | "singbox";

export type CoreKitValidationIssue = {
  readonly code: string;
  readonly path: string;
  readonly message: string;
  readonly severity?: "error" | "warning" | "info";
};

export type CoreKitValidationResult<T = unknown> =
  | {
      readonly ok: true;
      readonly config: T;
      /** Warnings and hints of a config that can be used. Only the `singbox` kind reports them here. */
      readonly issues: readonly CoreKitValidationIssue[];
    }
  | {
      readonly ok: false;
      readonly issues: readonly CoreKitValidationIssue[];
    };

export type CoreConfigTemplateResult = {
  readonly kind: CoreKind;
  readonly configJson: string;
  readonly generated?: Record<string, unknown>;
};

export type CoreKitCapabilities = {
  readonly coreConfigTemplate: boolean;
  readonly rawConfigValidation: boolean;
  readonly keyGeneration: boolean;
  readonly formDrafts: boolean;
  readonly clientLinks: boolean;
};

export type CoreKitValidationOptions = {
  readonly xrayVersion?: string;
  /** Such as `1.14.10`. The newest release the kit knows when left out. */
  readonly singboxVersion?: string;
  /** Tags of sing-box inbounds the panel leaves alone, so that they may have users of their own. */
  readonly singboxExcludedInbounds?: readonly string[];
};

export type CoreKit<T = unknown> = {
  readonly kind: CoreKind;
  readonly label: string;
  readonly browserSafe: true;
  readonly capabilities: CoreKitCapabilities;
  createDefaultConfigJson(): CoreConfigTemplateResult;
  validateConfig(input: unknown, options?: CoreKitValidationOptions): CoreKitValidationResult<T>;
};


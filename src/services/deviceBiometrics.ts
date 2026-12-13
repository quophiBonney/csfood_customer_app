import ReactNativeBiometrics from "react-native-biometrics";

const rnBiometrics = new ReactNativeBiometrics();

/** The library returns the bare base64 key; the server expects PEM. */
function toPem(base64: string) {
  const lines = base64.replace(/\s/g, "").match(/.{1,64}/g) ?? [];
  return `-----BEGIN PUBLIC KEY-----\n${lines.join("\n")}\n-----END PUBLIC KEY-----`;
}

export async function biometricsAvailable(): Promise<boolean> {
  try {
    const { available } = await rnBiometrics.isSensorAvailable();
    return available;
  } catch {
    return false;
  }
}

/** Plain "is this the phone's owner" prompt. */
export async function confirmBiometric(
  promptMessage: string,
): Promise<boolean> {
  try {
    const { success } = await rnBiometrics.simplePrompt({ promptMessage });
    return success;
  } catch {
    return false;
  }
}

export async function deviceKeyExists(): Promise<boolean> {
  try {
    const { keysExist } = await rnBiometrics.biometricKeysExist();
    return keysExist;
  } catch {
    return false;
  }
}

/** Creates a fresh biometric-protected key pair and returns the public half as PEM. */
export async function createDeviceKey(): Promise<string> {
  if (await deviceKeyExists()) await rnBiometrics.deleteKeys();
  const { publicKey } = await rnBiometrics.createKeys();
  return toPem(publicKey);
}

export type SignResult =
  { ok: true; signature: string } | { ok: false; cancelled: boolean };

/** Shows the fingerprint/face prompt and signs the server's challenge. */
export async function signNonce(
  nonce: string,
  promptMessage: string,
): Promise<SignResult> {
  try {
    const result = await rnBiometrics.createSignature({
      promptMessage,
      payload: nonce,
      cancelButtonText: "Cancel",
    });
    if (result.success && result.signature) {
      return { ok: true, signature: result.signature };
    }
    const err = String(
      (result as { error?: string }).error ?? "",
    ).toLowerCase();
    return { ok: false, cancelled: err.includes("cancel") };
  } catch {
    return { ok: false, cancelled: false };
  }
}

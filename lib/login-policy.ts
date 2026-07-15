export async function finalizeLoginAttempt(
  validCredentials: boolean,
  recordFailure: () => Promise<unknown>,
  clearFailures: () => Promise<unknown>,
): Promise<boolean> {
  if (validCredentials) {
    await clearFailures();
    return true;
  }
  await recordFailure();
  return false;
}

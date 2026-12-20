export function normalizeDependencies(
  dependencies: Readonly<Record<string, string>> | undefined,
  resolvedVersions?: Readonly<Record<string, string>>,
): Array<{ name: string; version: string }> {
  return Object.entries(dependencies ?? {}).map(([name, specifier]) => {
    const declared = specifier.trim()
    const resolved = resolvedVersions?.[name]?.trim()
    const version = resolved || declared
    // A workspace reference or local source path is not a publishable version.
    return { name, version: !version || /[:/\\]/.test(version) ? '—' : version }
  })
}

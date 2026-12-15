/**
 * The launch market (decision D-01, ET-054): a Sylhet pilot, configurable without a code change.
 *
 * - `EXPO_PUBLIC_LAUNCH_CITY` unset  -> 'Sylhet'
 * - `EXPO_PUBLIC_LAUNCH_CITY=Dhaka`  -> 'Dhaka'
 * - `EXPO_PUBLIC_LAUNCH_CITY=` (empty) -> no city restriction (all of Bangladesh)
 */
export function resolveLaunchCity(raw: string | undefined): string | undefined {
  if (raw === undefined) return 'Sylhet';
  const city = raw.trim().slice(0, 40);
  return city === '' ? undefined : city;
}

/** Text for the location label, e.g. "Sylhet, Bangladesh" or just "Bangladesh". */
export function launchLocationLabel(city: string | undefined): string {
  return city ? `${city}, Bangladesh` : 'Bangladesh';
}

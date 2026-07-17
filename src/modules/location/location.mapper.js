export function mapLocation(location) {
  return {
    ehr_id: location.id,
    display_name: location.name ?? null,
  };
}

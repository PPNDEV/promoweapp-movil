export function nextEnabledOption(options, current, direction) {
  if (!options.length) return -1;
  for (let step = 1; step <= options.length; step++) {
    const index = (current + direction * step + options.length * 2) % options.length;
    if (!options[index].disabled) return index;
  }
  return -1;
}

export function matchOption(options, query, current = -1) {
  const normalize = value => String(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();
  const search = normalize(query);
  if (!search) return -1;
  for (let step = 1; step <= options.length; step++) {
    const index = (current + step + options.length) % options.length;
    if (!options[index].disabled && normalize(options[index].label).startsWith(search)) return index;
  }
  return -1;
}

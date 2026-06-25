const REQUEST_NUMBER_PREFIX = "REQ-";

export function formatRequestNumber(value: number) {
  return `${REQUEST_NUMBER_PREFIX}${String(value).padStart(4, "0")}`;
}

/**
 * Pure helper for tests and imported/static data. New ticket creation should
 * allocate with the DB-backed request_number_seq via allocateRequestNumber().
 */
export function nextRequestNumber(existingRequestNumbers: string[]) {
  const max = existingRequestNumbers.reduce((currentMax, requestNumber) => {
    const match = /^REQ-(\d+)$/u.exec(requestNumber);
    if (!match) {
      return currentMax;
    }

    return Math.max(currentMax, Number(match[1]));
  }, 0);

  return formatRequestNumber(max + 1);
}

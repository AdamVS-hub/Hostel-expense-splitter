export function rupeesToPaise(rupees) {
  const value = typeof rupees === 'number' ? String(rupees) : rupees;
  if (typeof value !== 'string' || !/^(?:\d+|\d*\.\d{1,2})$/.test(value.trim())) {
    throw new RangeError('Enter a positive rupee amount with at most two decimal places.');
  }

  // Build the integer from digits so amounts such as 1.15 never need rounding.
  const [whole, fraction = ''] = value.trim().split('.');
  const paise = Number(whole + fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(paise) || paise <= 0) {
    throw new RangeError('Amount must be positive and fit in a safe integer number of paise.');
  }
  return paise;
}

export function splitEqually(rupees, memberIds) {
  const amountPaise = rupeesToPaise(rupees);
  if (!Array.isArray(memberIds) || memberIds.length === 0) {
    throw new RangeError('Select at least one member.');
  }

  const ids = Array.from(memberIds, id => {
    if (typeof id !== 'string' || !id.trim()) {
      throw new TypeError('Each selected member must have an ID.');
    }
    return id.trim().toLowerCase();
  });
  const participants = [...new Set(ids)].sort();
  const baseShare = Math.floor(amountPaise / participants.length);
  const remainder = amountPaise % participants.length;

  // The first members in ID order each get one of the leftover paise.
  const shares = participants.map((memberId, index) => ({
    memberId,
    amountPaise: baseShare + (index < remainder ? 1 : 0),
  }));
  return { amountPaise, shares };
}

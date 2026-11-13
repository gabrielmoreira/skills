function totalAmounts(rows) {
  return rows.reduce((total, row) => total + row.amount, 0);
}

module.exports = { totalAmounts };

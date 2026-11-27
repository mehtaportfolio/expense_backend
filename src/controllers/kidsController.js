const kidsService = require('../services/kidsService');

const isValidDate = date => typeof date === 'string'
  && /^\d{4}-\d{2}-\d{2}$/.test(date)
  && Number(date.slice(0, 4)) > 0
  && !Number.isNaN(Date.parse(`${date}T00:00:00Z`))
  && new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;

const validateTransaction = (body, requireDate = false) => {
  const { date, person_name, amount } = body || {};
  const parsedAmount = Number(amount);

  if (typeof person_name !== 'string' || !person_name.trim()) {
    return { error: 'Person name is required' };
  }
  if ((requireDate || date !== undefined) && !isValidDate(date)) {
    return { error: 'A valid date in YYYY-MM-DD format is required' };
  }
  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    return { error: 'Amount must be greater than zero' };
  }

  return {
    transaction: {
      ...(date ? { date } : {}),
      person_name: person_name.trim(),
      amount: parsedAmount
    }
  };
};

const addTransaction = async (req, res) => {
  const validation = validateTransaction(req.body);
  if (validation.error) return res.status(400).json({ error: validation.error });

  try {
    const transaction = await kidsService.addTransaction(validation.transaction);
    res.status(201).json(transaction);
  } catch (error) {
    console.error('Error in addKidsTransaction:', error);
    res.status(500).json({ error: error.message });
  }
};

const getTransactions = async (req, res) => {
  const { date, person_name } = req.query;
  const personName = typeof person_name === 'string' ? person_name.trim() : '';

  if (!date && !personName) {
    return res.status(400).json({ error: 'A date or person name filter is required' });
  }
  if (date !== undefined && !isValidDate(date)) {
    return res.status(400).json({ error: 'A valid date in YYYY-MM-DD format is required' });
  }
  if (person_name !== undefined && !personName) {
    return res.status(400).json({ error: 'A valid person name is required' });
  }

  try {
    const transactions = await kidsService.getTransactions({ date, personName });
    res.json(transactions);
  } catch (error) {
    console.error('Error in getKidsTransactions:', error);
    res.status(500).json({ error: error.message });
  }
};

const getPersonNames = async (req, res) => {
  try {
    const names = await kidsService.getPersonNames();
    res.json(names);
  } catch (error) {
    console.error('Error in getKidsPersonNames:', error);
    res.status(500).json({ error: error.message });
  }
};

const updateTransaction = async (req, res) => {
  const id = Number(req.params.id);
  const validation = validateTransaction(req.body, true);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'A valid transaction id is required' });
  }
  if (validation.error) return res.status(400).json({ error: validation.error });

  try {
    const transaction = await kidsService.updateTransaction(id, validation.transaction);
    res.json(transaction);
  } catch (error) {
    console.error('Error in updateKidsTransaction:', error);
    res.status(500).json({ error: error.message });
  }
};

const deleteTransaction = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'A valid transaction id is required' });
  }

  try {
    await kidsService.deleteTransaction(id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error in deleteKidsTransaction:', error);
    res.status(500).json({ error: error.message });
  }
};

const getMonthlySummary = async (req, res) => {
  const { month } = req.query;
  const match = typeof month === 'string' && month.match(/^(\d{4})-(0[1-9]|1[0-2])$/);

  if (!match || Number(match[1]) < 1) {
    return res.status(400).json({ error: 'A valid month in YYYY-MM format is required' });
  }

  const year = Number(match[1]);
  const monthNumber = Number(match[2]);
  const nextMonthYear = monthNumber === 12 ? year + 1 : year;
  const nextMonthNumber = monthNumber === 12 ? 1 : monthNumber + 1;
  const startDate = `${match[0]}-01`;
  const endDate = `${nextMonthYear}-${String(nextMonthNumber).padStart(2, '0')}-01`;

  try {
    const summary = await kidsService.getMonthlySummary(startDate, endDate);
    res.json(summary);
  } catch (error) {
    console.error('Error in getKidsMonthlySummary:', error);
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  addTransaction,
  deleteTransaction,
  getMonthlySummary,
  getPersonNames,
  getTransactions,
  updateTransaction
};

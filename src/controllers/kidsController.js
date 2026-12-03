const kidsService = require('../services/kidsService');

const isValidDate = date => typeof date === 'string'
  && /^\d{4}-\d{2}-\d{2}$/.test(date)
  && Number(date.slice(0, 4)) > 0
  && !Number.isNaN(Date.parse(`${date}T00:00:00Z`))
  && new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;

const getFilterOptions = (query, requireFilter = false) => {
  const exactDate = query.date;
  const fromDate = query.from_date || exactDate;
  const toDate = query.to_date || exactDate;
  const personName = typeof query.person_name === 'string' ? query.person_name.trim() : '';

  if ((exactDate !== undefined && !isValidDate(exactDate))
    || (query.from_date !== undefined && !isValidDate(query.from_date))
    || (query.to_date !== undefined && !isValidDate(query.to_date))) {
    return { error: 'Dates must be valid and use YYYY-MM-DD format' };
  }
  if ((fromDate && toDate) && fromDate > toDate) {
    return { error: 'From date must be on or before to date' };
  }
  if (query.person_name !== undefined && !personName) {
    return { error: 'A valid person name is required' };
  }
  if (requireFilter && !fromDate && !toDate && !personName) {
    return { error: 'A date range or person name filter is required' };
  }

  return {
    filters: {
      fromDate,
      toDate,
      personName
    }
  };
};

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
  const filterOptions = getFilterOptions(req.query, true);
  if (filterOptions.error) return res.status(400).json({ error: filterOptions.error });

  try {
    const transactions = await kidsService.getTransactions(filterOptions.filters);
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

const getSummary = async (req, res) => {
  const filterOptions = getFilterOptions(req.query);
  if (filterOptions.error) return res.status(400).json({ error: filterOptions.error });

  try {
    const summary = await kidsService.getSummary(filterOptions.filters);
    res.json(summary);
  } catch (error) {
    console.error('Error in getKidsSummary:', error);
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  addTransaction,
  deleteTransaction,
  getSummary,
  getPersonNames,
  getTransactions,
  updateTransaction
};

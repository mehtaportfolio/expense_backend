const supabase = require('../config/supabase');

class KidsService {
  async addTransaction({ date, person_name, amount }) {
    const transaction = { person_name, amount };
    if (date) transaction.date = date;

    const { data, error } = await supabase
      .from('kids_transactions')
      .insert(transaction)
      .select('id, date, person_name, amount')
      .single();

    if (error) throw error;
    return data;
  }

  async getTransactions({ fromDate, toDate, personName }) {
    const transactions = [];
    let from = 0;
    const batchSize = 1000;
    let hasMore = true;

    while (hasMore) {
      let query = supabase
        .from('kids_transactions')
        .select('id, date, person_name, amount')
        .order('date', { ascending: false })
        .order('id', { ascending: false });

      if (fromDate) query = query.gte('date', fromDate);
      if (toDate) query = query.lte('date', toDate);
      if (personName) query = query.eq('person_name', personName);

      const { data, error } = await query.range(from, from + batchSize - 1);
      if (error) throw error;

      if (!data || data.length === 0) {
        hasMore = false;
      } else {
        transactions.push(...data);
        from += batchSize;
        hasMore = data.length === batchSize;
      }
    }

    return transactions;
  }

  async getPersonNames() {
    const names = new Set();
    let from = 0;
    const batchSize = 1000;
    let hasMore = true;

    while (hasMore) {
      const { data, error } = await supabase
        .from('kids_transactions')
        .select('person_name')
        .order('person_name', { ascending: true })
        .range(from, from + batchSize - 1);

      if (error) throw error;

      if (!data || data.length === 0) {
        hasMore = false;
      } else {
        data.forEach(({ person_name }) => names.add(person_name));
        from += batchSize;
        hasMore = data.length === batchSize;
      }
    }

    return Array.from(names);
  }

  async updateTransaction(id, { date, person_name, amount }) {
    const { data, error } = await supabase
      .from('kids_transactions')
      .update({ date, person_name, amount })
      .eq('id', id)
      .select('id, date, person_name, amount')
      .single();

    if (error) throw error;
    return data;
  }

  async deleteTransaction(id) {
    const { error } = await supabase
      .from('kids_transactions')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return true;
  }

  async getSummary({ fromDate, toDate, personName }) {
    const transactions = [];
    let from = 0;
    const batchSize = 1000;
    let hasMore = true;

    while (hasMore) {
      let query = supabase
        .from('kids_transactions')
        .select('amount')
        .order('id', { ascending: true });

      if (fromDate) query = query.gte('date', fromDate);
      if (toDate) query = query.lte('date', toDate);
      if (personName) query = query.eq('person_name', personName);

      const { data, error } = await query.range(from, from + batchSize - 1);

      if (error) throw error;

      if (!data || data.length === 0) {
        hasMore = false;
      } else {
        transactions.push(...data);
        from += batchSize;
        hasMore = data.length === batchSize;
      }
    }

    return {
      amount: transactions.reduce((sum, transaction) => sum + Number(transaction.amount), 0),
      count: transactions.length
    };
  }
}

module.exports = new KidsService();

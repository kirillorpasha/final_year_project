const Analysis = require("../models/Analysis");
const { HISTORY_PAGE_SIZE } = require("../utils/constants");
const response = require("../utils/apiResponse");

// GET /api/history  [protected]
const getHistory = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, parseInt(req.query.limit) || HISTORY_PAGE_SIZE);
    const skip = (page - 1) * limit;

    const filter = { userId: req.user._id };

    // Optional symbol filter
    if (req.query.symbol) {
      filter.assetSymbol = req.query.symbol.toUpperCase();
    }

    const [records, total] = await Promise.all([
      Analysis.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select("-chartSeries -decisionTrace -__v"),
      Analysis.countDocuments(filter),
    ]);

    return response.success(res, {
      records,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/history/:id  [protected]
const getHistoryById = async (req, res, next) => {
  try {
    const record = await Analysis.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!record) {
      return response.notFound(res, "History record not found");
    }

    return response.success(res, record);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/history/:id  [protected]
const deleteHistory = async (req, res, next) => {
  try {
    const record = await Analysis.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!record) {
      return response.notFound(res, "History record not found");
    }

    return response.success(res, { deleted: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
};

module.exports = { getHistory, getHistoryById, deleteHistory };

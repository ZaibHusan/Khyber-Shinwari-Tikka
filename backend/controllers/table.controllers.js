import {
  getPublicTablesListService,
  getPublicTableStateService,
  verifyTableCodeService,
  submitTableRequestService,
  submitTablePaymentChoiceService,
  getPendingTableRequestsService,
  approveTableRequestService,
  rejectTableRequestService,
  rotateTableCodeService,
} from '../services/table.services.js';

export const getPublicTablesList = async (req, res) => {
  try {
    const data = await getPublicTablesListService();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Could not load tables list',
    });
  }
};

export const getPublicTableState = async (req, res) => {
  try {
    const data = await getPublicTableStateService(req.params.tableId);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Could not load table menu',
    });
  }
};

export const verifyTableCode = async (req, res) => {
  try {
    const data = await verifyTableCodeService(req.params.tableId, req.body.code);
    return res.status(200).json({
      success: true,
      message: 'Table code verified!',
      data,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Could not verify table code',
    });
  }
};

export const submitTableRequest = async (req, res) => {
  try {
    const data = await submitTableRequestService(req.params.tableId, req.body);
    return res.status(201).json({
      success: true,
      message: 'Sent to staff! Waiting for confirmation.',
      data,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Could not send order request',
    });
  }
};

export const getPendingTableRequests = async (req, res) => {
  try {
    const data = await getPendingTableRequestsService();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Could not load pending table requests',
    });
  }
};

export const approveTableRequest = async (req, res) => {
  try {
    const data = await approveTableRequestService(req.params.requestId, req.body);
    return res.status(200).json({
      success: true,
      message: `Approved and added to Order #${data.order.orderCode}`,
      data,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Could not approve table request',
    });
  }
};

export const rejectTableRequest = async (req, res) => {
  try {
    const data = await rejectTableRequestService(
      req.params.requestId,
      req.body?.reason
    );
    return res.status(200).json({
      success: true,
      message: 'Table request removed.',
      data,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Could not reject table request',
    });
  }
};

export const rotateTableCode = async (req, res) => {
  try {
    const data = await rotateTableCodeService(req.params.tableId);
    return res.status(200).json({
      success: true,
      message: `New code for ${data.name}: ${data.visitCode}`,
      data,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Could not rotate table code',
    });
  }
};

export const submitTablePaymentChoice = async (req, res) => {
  try {
    const data = await submitTablePaymentChoiceService(
      req.params.tableId,
      req.body,
      req.file
    );
    return res.status(200).json({
      success: true,
      message: 'Payment preference sent to staff!',
      data,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Could not save payment preference',
    });
  }
};

import {
  getOverdueAlerts,
  dismissOverdueAlert,
} from "../services/alert.service.js";

export const getAlertsController = async (req, res) => {
  try {
    const alerts = await getOverdueAlerts(req.user.id);

    return res.status(200).json({
      success: true,
      count: alerts.length,
      alerts,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch alerts",
    });
  }
};

export const dismissAlertController = async (req, res) => {
  try {
    await dismissOverdueAlert(req.params.taskId, req.user.id);

    return res.status(200).json({
      success: true,
      message: "Alert dismissed",
    });
  } catch (error) {
    if (error.message === "ALERT_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Overdue alert not found",
      });
    }

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to dismiss alert",
    });
  }
};

const Activitymodel = require("../Model/Activitymodel");

async function getActivities(req, res) {
  try {
    const taskId = req.query.taskId;
    if (!taskId) return res.status(400).json({ error: "Thiếu taskId" });
    res.json(await Activitymodel.getActivitiesByTask(taskId));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { getActivities };
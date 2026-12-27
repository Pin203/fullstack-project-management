const router = require("express").Router();
const pool = require("../config/db");
const auth = require("../Middleware/auth");
const { serverError } = require("../utils/serverError");

const scope = `JOIN board_access a ON a.board_id=t.board_id AND a.user_id=t.assignee_id
               WHERE t.assignee_id=? AND t.assignment_notice IS NOT NULL`;

router.get("/", auth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT t.id, t.board_id, t.title, t.assignment_notice AS notice, b.name AS board
       FROM tasks t JOIN boards b ON b.id=t.board_id ${scope} ORDER BY t.assigned_at DESC`,
      [req.userId]
    );
    res.json(rows);
  } catch (e) {
    return serverError(res, e);
  }
});

router.delete("/:notice", auth, async (req, res) => {
  try {
    await pool.query(
      `UPDATE tasks t JOIN board_access a ON a.board_id=t.board_id AND a.user_id=t.assignee_id
       SET t.assignment_notice=NULL WHERE t.assignee_id=? AND t.assignment_notice=?`,
      [req.userId, req.params.notice]
    );
    res.json({ success: true });
  } catch (e) {
    return serverError(res, e);
  }
});

module.exports = router;

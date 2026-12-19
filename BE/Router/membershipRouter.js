const express = require("express");
const router = express.Router();
const auth = require("../Middleware/auth");
const membershipController = require("../Controller/membershipController");

// Mọi route đều cần đăng nhập (auth) vì phải biết AI đang gọi để kiểm tra quyền
router.post("/invite", auth, membershipController.inviteMember);
router.post("/accept-invitation", auth, membershipController.acceptInvitation);
router.get("/:workspaceId", auth, membershipController.getMembers);
router.put("/:id/owner", auth, membershipController.transferOwner);
router.put("/:id", auth, membershipController.updateRole);
router.delete("/:id", auth, membershipController.removeMember);

module.exports = router;
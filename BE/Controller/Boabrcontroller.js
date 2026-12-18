const { serverError } = require("../utils/serverError");
const Boabrmodel = require("../Model/Boabrmodel");


async function getBoabr(req, res) {

    try {
        // Lấy giá trị boardId từ URL
        
        const projectId = req.query.projectId;
        
        // Gọi xuống Model, đưa boardId vào, nhờ Model đi hỏi database
       
        const board = await Boabrmodel.getboardIdbuyProject(projectId);
        // Trả kết quả (mảng các task) về cho trình duyệt, dạng JSON
        // -> đi ngược lên Router -> lên trình duyệt, hiện lên màn hình
        res.json(board)
    } catch (err) {
        return serverError(res, err);
    }
}
async function createBoabr(req, res) {
    try {
        // lấy giá trị 
        const { id, name,projectId} = req.body;
        // gửi xuống model 
        await Boabrmodel.creatboabr(id, name, projectId);

        res.status(201).json({ message: "Tạo task thành công" });
    } catch (err) {
        return serverError(res, err);
    }

}
async function updateboabr(req, res) {
    try {
        // lấy giá trị 
        const { name,id} = req.body;
        // gửi xuống model 
      
       const affected =  await Boabrmodel.updateboabr(name,id);
       
        if (affected === 0) {
            return res.status(404).json({ message: "Không tìm thấy boabr để cập nhật" });
        }
        res.status(200).json({ message: "update thành công" });
    } catch (err) {
        return serverError(res, err);
    }

}
async function getBoardById(req, res) {
  try {
    const board = await Boabrmodel.getBoardById(req.params.id);
    if (!board) return res.status(404).json({ message: "Không tìm thấy bảng" });
    res.json({ ...board, role: req.role });
  } catch (err) {
    return serverError(res, err);
  }
}
async function deleteboabr(req, res) {
  try {
    const {id} = req.params;
   
    const affected = await Boabrmodel.deleteboabr(id);
     
    if (affected === 0) {
      return res.status(404).json({ message: "Không tìm thấy boabr để xóa" });
    }
    res.status(200).json({ message: "xóa thành công" });
  } catch (err) {
    return serverError(res, err);
  }
}
async function getMembers(req, res) {
  try {
    res.json(await Boabrmodel.getMembersByBoard(req.params.id));
  } catch (err) {
    return serverError(res, err);
  }
}
module.exports = {getBoabr,createBoabr,updateboabr,deleteboabr,getBoardById,getMembers};
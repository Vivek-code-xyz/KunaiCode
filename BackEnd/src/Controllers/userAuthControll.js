import { User } from "../models/user.js";
import { Submission } from "../models/submission.js";

export const deleteProfile = async (req, res) => {
  try {
    const userId = req.result._id;
    await User.findByIdAndDelete(userId);
    await Submission.deleteMany({ userId });
    res.status(200).send("User Deleted Successfully");
  } catch (e) {
    res.status(500).send("Error : " + e.message);
  }
};

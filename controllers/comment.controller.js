import commentModel from "../models/comment.model.js"
import userModel from "../models/user.model.js";
export const getPostComments = async (req,res)=>{
    const comments = await commentModel.find({post: req.params.postId}).populate("user","username img").sort({updatedAt: -1});
    res.json(comments)
}
export const addComment = async (req,res)=>{
    const clerkUserId = req.auth().userId;
    const postId = req.params.postId;
    if(!clerkUserId){
        return res.status(401).json("Not authenticated!")
    }
    const user = await userModel.findOne({clerkId: clerkUserId})

    const newComment = new commentModel({
        ...req.body, user:user._id,post: postId
    })
    const savedComment = await newComment.save();
    setTimeout(() => {
            res.status(201).json(savedComment)
    }, 3000);
}
export const deleteComment = async (req,res)=>{
    const clerkUserId = req.auth().userId;
    const commentId = req.params.id;
    console.log(commentId)
    if(!clerkUserId){
        return res.status(401).json("Not authenticated!")
    }
    const user = await userModel.findOne({clerkId: clerkUserId})
    console.log(user)
    const deletedComment = await commentModel.findOneAndDelete({
        _id: commentId,
        user: user._id
    })

    if(!deletedComment){
        res.status(403).json("You can delete only your comment!")
    }

    res.status(200).json("Comment deleted!")
}
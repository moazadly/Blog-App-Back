import ImageKit from "imagekit";
import postModel from "../models/post.model.js";
import userModel from "../models/user.model.js";
import dotenv, { parse } from "dotenv";
dotenv.config();

export const getPosts = async (req, res) => {
  const page = parseInt(req.query.page) || 1

  const limit = parseInt(req.query.limit) || 5
  const query = {};

  const cat = req.query.cat
  const author = req.query.author
  const searchQuery = req.query.search
  const sortQuery = req.query.sort

  if(cat){
    query.category = cat;
  }

  if(searchQuery)
  {
    query.title = {$regex: searchQuery, $options: "i"}
  }

  if(author){
    const user = await userModel.findOne({
      username: author
    }).select("_id")
    if(!user){
      return res.status(404).json("No post found!")
    }
    query.user = user._id;
  }
  
  let sortObj = {createdAt: -1}
  if(sortQuery){
    switch (sortQuery){
      case "newest":
        sortObj = {createdAt: -1}
        break;
      case "oldest":
        sortObj = {createdAt: 1}
        break;
      case "popular":
        sortObj = {visit: -1}
        break;
      case "trending":
        sortObj = {visit: -1}
        query.createdAt = {
          $gte: new Date(new Date().getTime() - 7 * 24 * 60 * 60 * 1000)
        }
        break;
      default:
        break;
    }
  }
  const posts = await postModel.find(query).populate("user","username").sort(sortObj).limit(limit).skip((page-1) * limit);
  const totalPosts = await postModel.countDocuments(query);
  const hasMore = page * limit < totalPosts;
  res.status(200).json({posts,hasMore});
};
export const getPost = async (req, res) => {
  const post = await postModel.findOne({ slug: req.params.slug }).populate(
  "user",
  "username img"
);
  res.status(200).json(post);
};
export const createPost = async (req, res) => {
  const clerkId = req.auth().userId;
  if(!clerkId){
    return res.status(401).json("not authenticated")
  }

  const existUser = await userModel.findOne({clerkId})
let slug = req.body.title.replace(/ /g,"-").toLowerCase()

let existingPost = await postModel.findOne({slug})
let slugCounter = 2;
while(existingPost){
  const name = slug.split("-")[0]
  slug = `${name}-${slugCounter}` 
  existingPost = await postModel.findOne({slug});
  slugCounter++;
}

  const newPost = new postModel({user:existUser._id,slug,...req.body});

  const post = await newPost.save();
  res.status(200).json({
    message: "Post created successfully",
    post
  });
};
export const deletePost = async (req, res) => {
    const clerkId = req.auth().userId;

  if(!clerkId){
    return res.status(401).json("not authenticated")
  }

  const existUser = await userModel.findOne({clerkId})
  
  const deletedPost = await postModel.findByIdAndDelete({_id:req.params.id,
    user: existUser._id
  });
  if(!deletedPost){
    res.status(403).json("You can delete only your posts")
}
  res.status(200).json("Post deleted successfully");
};

const imagekit = new ImageKit({
  urlEndpoint: process.env.IK_URL_ENDPOINT,
  privateKey: process.env.IK_PRIVATE_KEY,
  publicKey: process.env.IK_PUBLIC_KEY,
})
export const uploadAuth = async(req,res)=>{
  const result = imagekit.getAuthenticationParameters();
  res.send(result);
}
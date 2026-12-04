const jwt  = require('jsonwebtoken');
const User = require('../models/User');

exports.protect = async (req,res,next)=>{
  let token;
  const authorization = req.headers.authorization;
  if (authorization && authorization.startsWith('Bearer ')){
    token = authorization.slice(7).trim();
  }
  if (!token){
    return res.status(401).json({success:false,message:'Not authorized. Please log in.'});
  }
  try{
    const decoded = jwt.verify(token,process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password');
    if (!req.user){
      return res.status(401).json({success:false,message:'User no longer exists.'});
    }
    if (!req.user.isActive){
      return res.status(401).json({success:false,message:'Account is deactivated.'});
    }
    next();
  } catch (err){
    return res.status(401).json({success:false,message:'Invalid or expired token.'});
  }
};

exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role '${req.user.role}' is not authorized for ${req.method} ${req.originalUrl}. Allowed: ${roles.join(', ')}`,
      });
    }
    next();
  };
};

exports.adminOrTeacher = [
  exports.protect,
  exports.authorize('admin', 'teacher'),
];
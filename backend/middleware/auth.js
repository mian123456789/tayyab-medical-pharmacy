const jwt = require("jsonwebtoken");
const User = require("../models/User");


async function protect(request, response, next) {
  const authorizationHeader = request.headers.authorization;

  if (!authorizationHeader || !authorizationHeader.startsWith("Bearer ")) {
    return response.status(401).json({
      message: "Not authorized, no token",
    });
  }

  try {
    const token = authorizationHeader.split(" ")[1];
    const tokenPayload = jwt.verify(token, process.env.JWT_SECRET);

    // Find the user in MongoDB without loading their password.
    const user = await User.findById(tokenPayload.id).select("-password");

    if (!user) {
      return response.status(401).json({
        message: "User not found",
      });
    }
    // Make the logged-in user available to the next middleware or controller.
    request.user = user;
    next();
  } catch (error) {
    return response.status(401).json({
      message: "Not authorized, invalid token",
    });
  }
}


function authorize(...allowedRoles) {
  function checkRole(request, response, next) {
    const userRole = request.user.role;
    const isAllowed = allowedRoles.includes(userRole);

    if (!isAllowed) {
      return response.status(403).json({
        message: `Access denied for role: ${userRole}`,
      });
    }
    next();
  }

  return checkRole;
}

module.exports = {
  protect,
  authorize,
};

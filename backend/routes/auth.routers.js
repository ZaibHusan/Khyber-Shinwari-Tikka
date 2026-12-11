import express from 'express';
import { authLogin, authLogout, authVerify } from '../controllers/auth.controllers.js';
import { authenticateAdmin } from '../middlewears/auth.middlewears.js';
import { loginRateLimiter } from '../middlewears/rateLimit.middlewear.js';


const authRouter = express.Router();

authRouter.get('/', (req, res) => {
    res.send('auth router running');
})

authRouter.post("/login", loginRateLimiter, authLogin);
authRouter.get("/verify",  authenticateAdmin, authVerify);
authRouter.post("/logout", authLogout);

export default authRouter
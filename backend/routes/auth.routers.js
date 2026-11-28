import express from 'express';
import { authLogin, authLogout, authVerify } from '../controllers/auth.controllers.js';
import { authenticateAdmin } from '../middlewears/auth.middlewears.js';


const authRouter = express.Router();

authRouter.get('/', (req, res) => {
    res.send('auth router running');
})

authRouter.post("/login", authLogin);
authRouter.get("/verify",  authenticateAdmin, authVerify);
authRouter.post("/logout", authLogout);

export default authRouter
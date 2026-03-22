import {Response, Request, NextFunction} from "express";
import { SessionUtils } from "../auth/utils/session.utils";

export async function authMiddleware(req: Request, res: Response, next: NextFunction) {
    let token: string | null = null;

    const header = req.headers.authorization;
    if (header && header.startsWith('Bearer ')) {
        token = header.split('Bearer ')[1];
    }

    if (!token && req.cookies && req.cookies.sessionToken) {
        token = req.cookies.sessionToken;
    }
    if (!token) {
        return res.status(401).json({success: false, message: 'No token provided'});
    }

    try {
        const session = await SessionUtils.validate(token);
        if (!session || !session.user) {
            return res.status(401).json({success: false, message: 'token invalid or expired'});
        }
        res.locals.user = session.user;
        next();
    } catch (err) {
        return res.status(401).json({success: false, message: 'token invalid or expired'});
    }
}


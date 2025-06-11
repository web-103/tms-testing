import { Socket, Namespace } from "socket.io";
import jwt from "jsonwebtoken";
import models from "../models/index";

// Extend the Socket interface to include userId on the socket object
export interface AuthenticatedSocket extends Socket {
  userId: number;
}

/**
 * Middleware to authorize incoming Socket.IO connections.
 *
 * @param io - The Socket.IO server instance
 */
export function authorizeSocket(namespace: Namespace): void {
  namespace.use(async (socket: Socket, next) => {
    const authError = new Error("not authorized");

    let socketHandshake = socket.handshake;

    if (
      !(
        socketHandshake?.headers &&
        socketHandshake?.headers?.authorization &&
        socketHandshake?.headers?.authorization !== ""
      )
    ) {
      return next(authError);
    }

    const authHeader = socketHandshake?.headers?.authorization;
    let token =
      authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.split(" ")[1]
        : null;

    if (!token) {
      return next(authError);
    }

    let payload: any;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET as string);
    } catch (err) {
      return next(authError);
    }

    try {
      const user = await models.Users.findByPk(payload.id);

      if (!user) {
        return next(authError);
      }

      (socket as AuthenticatedSocket).userId = payload.id;
      next();
    } catch (dbErr) {
      return next(authError);
    }
  });
}

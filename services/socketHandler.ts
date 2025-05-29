import { addSocketIdToUser } from "../controller/userController";
import { authorizeSocket } from "../middlewares/socketAuthMiddleware";
import { Server as IOServer, Socket } from "socket.io";

// Extend the Socket interface to include userId  
declare module "socket.io" {
  interface Socket {
    userId?: number;
  }
}

async function initSocket(ioInstance: IOServer): Promise<IOServer> {
  authorizeSocket(ioInstance);

  ioInstance.on("connection", async (socket: Socket) => {
    await addSocketIdToUser(socket.id, socket?.userId);

    if (socket.userId) {
      ioInstance.to(socket.id).emit("connection_success", {
        message: "Socket connection established successfully",
        userId: socket.userId,
      });
    } else {
      console.warn(`No userId on socket ${socket.id}`);
    }

    socket.on("disconnect", async () => {
      console.log(`Client disconnected: ${socket.id}`);
    });
  });

  return ioInstance;
}

export { initSocket };

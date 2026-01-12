import { addSocketIdToUser } from "../controller/userController";
import { authorizeSocket } from "../middlewares/socketAuthMiddleware";
import { Server as IOServer, Socket } from "socket.io";
import { userSocketMap } from "./socketManager";

// Extend the Socket interface to include userId
declare module "socket.io" {
  interface Socket {
    userId?: number;
  }
}

async function initSocket(ioInstance: IOServer): Promise<IOServer> {
  const ioData = ioInstance.of(process.env.SOCKET_URL ? `/${process.env.SOCKET_URL}/socket.io` : '/socket.io');
  authorizeSocket(ioData);

  ioData.on("connection", async (socket: Socket) => {
    console.log(`Client connected: ${socket.id}`);
    console.log("Socket userId:", socket.userId);
    const userId = Number(socket?.userId); // pass from client
    if (userId) {
      userSocketMap.set(userId, socket.id);
    }

    await addSocketIdToUser(socket.id, socket?.userId);

    if (socket.userId) {
      ioData.to(socket.id).emit("connection_success", {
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

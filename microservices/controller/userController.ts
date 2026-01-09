import models from "../models/index";

export const addSocketIdToUser = async (socketId: string, userId: number) => {
  if (!socketId || !userId) {
    console.error("Missing socketId or userId.");
    return;
  }

  try {
    await models.Users.update(
      {
        socketId: socketId,
      },
      {
        where: { id: +userId },
      }
    );
  } catch (error) {
    console.error("Failed to update socketId for user:", error);
  }
};

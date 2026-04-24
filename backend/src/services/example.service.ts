import prisma from '../config/db';

export const getExampleData = async () => {
  // Example of using prisma:
  // return await prisma.user.findMany();
  return { message: 'Hello from PERN stack boilerplate!' };
};

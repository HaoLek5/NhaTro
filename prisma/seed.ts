import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = "demo@nhatro.vn";
  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    console.log("Demo data already exists:", email);
    return;
  }

  const passwordHash = await bcrypt.hash("123456", 10);

  const owner = await prisma.user.create({
    data: {
      email,
      passwordHash,
      fullName: "Nguyễn Văn Minh",
      displayName: "Minh",
      salutation: "anh",
      phone: "0901234567",
      bankCode: "MB",
      bankAccountNumber: "0901234567",
      bankAccountName: "NGUYEN VAN MINH",
      onboardingCompleted: true,
    },
  });

  const property = await prisma.property.create({
    data: {
      ownerId: owner.id,
      name: "Nhà trọ Sư Vạn Hạnh",
      address: "123 Sư Vạn Hạnh, Quận 10, TP. Hồ Chí Minh",
      elecPrice: 3500,
      waterMode: "per_person",
      waterPrice: 100000,
      internetFee: 100000,
      trashFee: 30000,
      serviceFee: 50000,
      motorbikeFee: 100000,
      dueDay: 5,
    },
  });

  const rooms = await Promise.all([
    prisma.room.create({
      data: {
        propertyId: property.id,
        code: "101",
        floor: 1,
        baseRent: 3500000,
        status: "occupied",
        initialElec: 1250,
        initialWater: 42,
      },
    }),
    prisma.room.create({
      data: {
        propertyId: property.id,
        code: "102",
        floor: 1,
        baseRent: 3500000,
        status: "occupied",
        initialElec: 840,
        initialWater: 28,
      },
    }),
    prisma.room.create({
      data: {
        propertyId: property.id,
        code: "201",
        floor: 2,
        baseRent: 3800000,
        status: "occupied",
        initialElec: 2100,
        initialWater: 65,
      },
    }),
    prisma.room.create({
      data: {
        propertyId: property.id,
        code: "202",
        floor: 2,
        baseRent: 3800000,
        status: "vacant",
        initialElec: 500,
        initialWater: 15,
      },
    }),
    prisma.room.create({
      data: {
        propertyId: property.id,
        code: "203",
        floor: 2,
        baseRent: 3800000,
        status: "maintenance",
        initialElec: 320,
        initialWater: 10,
      },
    }),
  ]);

  const tenant1 = await prisma.tenant.create({
    data: {
      ownerId: owner.id,
      fullName: "Trần Thị Lan",
      phone: "0912345678",
      cccdNumber: "079199001234",
    },
  });

  const tenant2 = await prisma.tenant.create({
    data: {
      ownerId: owner.id,
      fullName: "Lê Quốc Bảo",
      phone: "0934567890",
      cccdNumber: "079200005678",
    },
  });

  const tenant3 = await prisma.tenant.create({
    data: {
      ownerId: owner.id,
      fullName: "Phạm Minh Anh",
      phone: "0978123456",
      cccdNumber: "079198009012",
    },
  });

  const expiringSoon = new Date();
  expiringSoon.setDate(expiringSoon.getDate() + 18);

  await prisma.lease.createMany({
    data: [
      {
        roomId: rooms[0].id,
        tenantId: tenant1.id,
        moveInDate: new Date("2026-06-01"),
        contractEndDate: new Date("2027-06-01"),
        monthlyRent: 3500000,
        depositAmount: 3500000,
        occupantsCount: 2,
        motorbikeCount: 1,
        status: "active",
      },
      {
        roomId: rooms[1].id,
        tenantId: tenant2.id,
        moveInDate: new Date("2026-01-15"),
        contractEndDate: expiringSoon,
        monthlyRent: 3500000,
        depositAmount: 3500000,
        occupantsCount: 1,
        motorbikeCount: 1,
        status: "active",
      },
      {
        roomId: rooms[2].id,
        tenantId: tenant3.id,
        moveInDate: new Date("2026-08-01"),
        contractEndDate: new Date("2027-08-01"),
        monthlyRent: 3800000,
        depositAmount: 3800000,
        occupantsCount: 2,
        motorbikeCount: 2,
        status: "active",
      },
    ],
  });

  console.log("Seeded demo account: demo@nhatro.vn / 123456");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

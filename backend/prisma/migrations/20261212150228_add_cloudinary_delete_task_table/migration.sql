-- CreateTable
CREATE TABLE "cloudinary_delete_task" (
    "public_id" TEXT NOT NULL,
    "date_added" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cloudinary_delete_task_pkey" PRIMARY KEY ("public_id")
);

"use client";
import { undoImport } from "@/app/actions";
import { ConfirmDelete } from "@/components/forms";
export const UndoImport = ({ id, name }: { id: string; name: string }) => <ConfirmDelete what={name} warn="이 파일로 추가한 판매 기록이 함께 지워져요. 파일을 다시 올리면 되살릴 수 있어요." run={() => undoImport(id)} />;

import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { MATERIAL_CATEGORY_PRESETS } from '../../data/mockData';
import type { MaterialItem, ProjectMaterial } from '../../types/database';
import { formatVND, getTodayISO, parseNumberInput, formatNumberInput } from '../../utils/format';
import { Modal } from '../ui';

interface MaterialCategoryModalProps {
  open: boolean;
  onClose: () => void;
  projectId: number;
  editingMaterial: ProjectMaterial | null;
  onSave: (data: Omit<ProjectMaterial, 'id'>, existingId?: number) => void;
}

const EMPTY_ITEM: MaterialItem = {
  name: '',
  unit: 'cái',
  quantity: 1,
  unit_price: 0,
  total_price: 0,
};

export const MaterialCategoryModal: React.FC<MaterialCategoryModalProps> = ({
  open,
  onClose,
  projectId,
  editingMaterial,
  onSave,
}) => {
  const [categoryName, setCategoryName] = useState('');
  const [expenseDate, setExpenseDate] = useState(getTodayISO());
  const [note, setNote] = useState('');
  const [items, setItems] = useState<MaterialItem[]>([{ ...EMPTY_ITEM }]);

  useEffect(() => {
    if (!open) return;
    if (editingMaterial) {
      setCategoryName(editingMaterial.category_name);
      setExpenseDate(editingMaterial.expense_date || getTodayISO());
      setNote(editingMaterial.note || '');
      setItems(
        editingMaterial.items.length > 0
          ? editingMaterial.items.map((i) => ({ ...i }))
          : [{ ...EMPTY_ITEM }]
      );
    } else {
      setCategoryName('');
      setExpenseDate(getTodayISO());
      setNote('');
      setItems([{ ...EMPTY_ITEM }]);
    }
  }, [open, editingMaterial]);

  const updateItem = (idx: number, patch: Partial<MaterialItem>) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const next = { ...item, ...patch };
        next.total_price = Math.round((next.quantity || 0) * (next.unit_price || 0));
        return next;
      })
    );
  };

  const addRow = () => {
    setItems((prev) => [...prev, { ...EMPTY_ITEM }]);
  };

  const removeRow = (idx: number) => {
    setItems((prev) => (prev.length <= 1 ? [{ ...EMPTY_ITEM }] : prev.filter((_, i) => i !== idx)));
  };

  const validItems = items.filter((i) => i.name.trim() !== '');
  const totalAmount = validItems.reduce((sum, i) => sum + i.total_price, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryName.trim()) return;
    onSave(
      {
        project_id: projectId,
        category_name: categoryName.trim(),
        items: validItems,
        total_amount: totalAmount,
        expense_date: expenseDate || null,
        note: note.trim() || null,
      },
      editingMaterial?.id
    );
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingMaterial ? 'Cập nhật hạng mục vật liệu' : 'Thêm hạng mục vật liệu'}
      subtitle="Chọn nhanh hạng mục gợi ý hoặc gõ tay tên hạng mục, sau đó nhập chi tiết vật tư."
      maxWidth="4xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Preset chips */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
            Gợi ý hạng mục nhanh
          </label>
          <div className="flex flex-wrap gap-1.5">
            {MATERIAL_CATEGORY_PRESETS.map((preset) => {
              const active = categoryName === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCategoryName(preset)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {preset}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Tên hạng mục vật liệu <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={categoryName}
              onChange={(e) => setCategoryName(e.target.value)}
              placeholder="Chọn gợi ý phía trên hoặc tự nhập (vd: Chống thấm sân thượng)"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Ngày nhập</label>
            <input
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
          </div>
        </div>

        {/* Items table */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-semibold text-slate-800">
              Bảng chi tiết vật liệu ({validItems.length} dòng)
            </label>
            <button
              type="button"
              onClick={addRow}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm dòng vật liệu</span>
            </button>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[660px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-3 w-[34%]">Tên vật liệu</th>
                  <th className="py-2.5 px-2.5 w-[13%]">ĐVT</th>
                  <th className="py-2.5 px-2.5 w-[13%]">Số lượng</th>
                  <th className="py-2.5 px-2.5 w-[18%]">Đơn giá (₫)</th>
                  <th className="py-2.5 px-3 w-[17%] text-right">Thành tiền</th>
                  <th className="py-2.5 px-2 w-[5%]"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {items.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50">
                    <td className="p-2">
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => updateItem(idx, { name: e.target.value })}
                        placeholder="Tên vật tư (vd: Xi măng Hà Tiên)"
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="text"
                        value={item.unit}
                        onChange={(e) => updateItem(idx, { unit: e.target.value })}
                        placeholder="bao, m3..."
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={item.quantity === 0 ? '' : item.quantity}
                        onChange={(e) =>
                          updateItem(idx, { quantity: parseFloat(e.target.value) || 0 })
                        }
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm tabular-nums focus:border-blue-500 focus:outline-none"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={item.unit_price ? formatNumberInput(item.unit_price) : ''}
                        onChange={(e) =>
                          updateItem(idx, { unit_price: parseNumberInput(e.target.value) })
                        }
                        placeholder="0"
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm tabular-nums text-right focus:border-blue-500 focus:outline-none"
                      />
                    </td>
                    <td className="p-2 px-3 text-right font-semibold text-slate-800 tabular-nums">
                      {formatVND(item.total_price)}
                    </td>
                    <td className="p-2 text-center">
                      <button
                        type="button"
                        onClick={() => removeRow(idx)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Xóa dòng"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Ghi chú</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ghi chú nhà cung cấp, hóa đơn..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-3 flex items-center justify-between">
            <span className="text-sm font-medium text-slate-600">Tổng tiền hạng mục:</span>
            <span className="text-lg font-bold text-slate-900 tabular-nums">
              {formatVND(totalAmount)}
            </span>
          </div>
        </div>

        <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            {editingMaterial ? 'Lưu thay đổi' : 'Lưu hạng mục vật liệu'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

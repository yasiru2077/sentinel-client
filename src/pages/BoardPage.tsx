import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import {
  DndContext, DragOverlay, closestCorners,
  PointerSensor, useSensor, useSensors,
  type DragStartEvent, type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext, horizontalListSortingStrategy,
  useSortable, arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import toast from 'react-hot-toast';
import {
  CircleDot, Clock, Trash2, X, Plus, Loader2,
  ChevronDown, GripVertical, Flag, AlignLeft, Layers,
  CheckCircle2, UserPlus,
} from 'lucide-react';
import { stageApi } from '@/api/stage';
import { taskApi } from '@/api/task';
import { projectMemberApi } from '@/api/project';
import { companyApi } from '@/api/company';
import { useAppStore } from '@/store/appStore';
import { getErrorMessage } from '@/lib/axios';
import { Avatar } from '@/components/ui/Avatar';
import { T } from '@/styles/tokens';
import type {
  StageResponse, TaskResponse,
  ProjectMemberResponse, Priority, RoleResponse,
} from '@/types';

// ─── Constants ──────────────────────────────────────────────────────────────

const STAGE_COLORS = [T.blue, T.mint, T.amber, T.violet, T.red, T.muted];

const PRIORITIES: { value: Priority; label: string; color: string; emoji: string }[] = [
  { value: 'URGENT', label: 'Urgent',  color: T.red,   emoji: '🔴' },
  { value: 'HIGH',   label: 'High',    color: T.amber, emoji: '🟠' },
  { value: 'NORMAL', label: 'Normal',  color: T.blue,  emoji: '🔵' },
  { value: 'LOW',    label: 'Low',     color: T.muted, emoji: '⚪' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function timeAgo(dateStr: string) {
  if (!dateStr) return 'now';
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

function getPriorityMeta(p: Priority) {
  return PRIORITIES.find(x => x.value === p) ?? PRIORITIES[2];
}

// ─── Priority Selector ───────────────────────────────────────────────────────

function PrioritySelector({
  value,
  onChange,
}: {
  value: Priority;
  onChange: (p: Priority) => void;
}) {
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {PRIORITIES.map((p) => {
        const active = value === p.value;
        return (
          <button
            key={p.value}
            type="button"
            onClick={() => onChange(p.value)}
            style={{
              borderColor: active ? p.color : T.border,
              background: active ? `${p.color}1a` : T.surface2,
              color: active ? p.color : T.muted,
            }}
            className="flex flex-col items-center gap-1 py-2 px-1 rounded-md border text-[10px] font-medium transition-all hover:border-[var(--faint)]"
          >
            <span className="text-[14px]">{p.emoji}</span>
            {p.label}
            {active && <CheckCircle2 size={10} style={{ color: p.color }} />}
          </button>
        );
      })}
    </div>
  );
}

// ─── Create Task Modal ───────────────────────────────────────────────────────

function CreateTaskModal({
  stages,
  defaultStageId,
  onClose,
  onCreate,
}: {
  stages: StageResponse[];
  defaultStageId: string;
  onClose: () => void;
  onCreate: (title: string, description: string, priority: Priority, stageId: string) => Promise<void>;
}) {
  const [title, setTitle]       = useState('');
  const [description, setDesc]  = useState('');
  const [priority, setPriority] = useState<Priority>('NORMAL');
  const [stageId, setStageId]   = useState(defaultStageId || stages[0]?.id || '');
  const [loading, setLoading]   = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { toast.error('Task title is required'); return; }
    if (!stageId)      { toast.error('Please select a stage'); return; }
    setLoading(true);
    try {
      await onCreate(title.trim(), description.trim(), priority, stageId);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4" onClick={onClose}>
      <div style={{ background: '#00000088' }} className="absolute inset-0" />
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ background: T.surface, borderColor: T.border }}
        className="relative w-full max-w-md rounded-xl border shadow-2xl pop flex flex-col"
      >
        {/* Header */}
        <div style={{ borderColor: T.border }} className="flex items-center justify-between px-5 py-4 border-b">
          <div className="flex items-center gap-2">
            <div style={{ background: `${T.mint}1a`, borderColor: `${T.mint}44` }} className="p-1.5 rounded-md border">
              <Plus size={13} style={{ color: T.mint }} />
            </div>
            <span className="font-semibold text-[14px]">New Task</span>
          </div>
          <button onClick={onClose} style={{ color: T.faint }} className="hover:text-white transition-colors">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-5">
          {/* Title */}
          <div>
            <label style={{ color: T.muted }} className="text-[11px] font-medium mb-1.5 flex items-center gap-1.5">
              <AlignLeft size={11} /> Task title <span style={{ color: T.red }}>*</span>
            </label>
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What needs to be done?"
              style={{ background: T.surface2, borderColor: T.border, color: T.text, caretColor: T.mint }}
              className="w-full rounded-lg border px-3 py-2.5 text-[13px] outline-none focus:border-[var(--mint)] transition-colors placeholder:text-[var(--faint)]"
            />
          </div>

          {/* Description */}
          <div>
            <label style={{ color: T.muted }} className="text-[11px] font-medium mb-1.5 flex items-center gap-1.5">
              <AlignLeft size={11} /> Description <span style={{ color: T.faint }}>(optional)</span>
            </label>
            <textarea
              value={description}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Add more details…"
              rows={2}
              style={{ background: T.surface2, borderColor: T.border, color: T.text, caretColor: T.mint }}
              className="w-full rounded-lg border px-3 py-2.5 text-[12px] outline-none focus:border-[var(--faint)] transition-colors placeholder:text-[var(--faint)] resize-none"
            />
          </div>

          {/* Priority */}
          <div>
            <label style={{ color: T.muted }} className="text-[11px] font-medium mb-2 flex items-center gap-1.5">
              <Flag size={11} /> Priority
            </label>
            <PrioritySelector value={priority} onChange={setPriority} />
          </div>

          {/* Stage */}
          {stages.length > 1 && (
            <div>
              <label style={{ color: T.muted }} className="text-[11px] font-medium mb-1.5 flex items-center gap-1.5">
                <Layers size={11} /> Stage
              </label>
              <div className="relative">
                <select
                  value={stageId}
                  onChange={(e) => setStageId(e.target.value)}
                  style={{ background: T.surface2, borderColor: T.border, color: T.text }}
                  className="w-full rounded-lg border px-3 py-2.5 text-[12px] outline-none appearance-none cursor-pointer focus:border-[var(--faint)] transition-colors pr-8"
                >
                  {stages.map(s => (
                    <option key={s.id} value={s.id}>{s.stageName}</option>
                  ))}
                </select>
                <ChevronDown size={13} style={{ color: T.faint }} className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              style={{ borderColor: T.border, color: T.muted }}
              className="flex-1 border rounded-lg py-2.5 text-[12px] hover:text-white hover:border-[var(--faint)] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !title.trim()}
              style={{ background: `${T.mint}1a`, color: T.mint, borderColor: `${T.mint}55` }}
              className="flex-1 border rounded-lg py-2.5 text-[12px] font-medium flex items-center justify-center gap-2 disabled:opacity-50 hover:bg-[rgba(110,231,183,0.2)] transition-colors"
            >
              {loading ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />}
              Create Task
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Create Stage Modal ──────────────────────────────────────────────────────

function CreateStageModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (name: string) => Promise<void>;
}) {
  const [name, setName]     = useState('');
  const [loading, setLoading] = useState(false);

  const SUGGESTIONS = ['To Do', 'In Progress', 'In Review', 'Done', 'Blocked'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { toast.error('Stage name is required'); return; }
    setLoading(true);
    try {
      await onCreate(name.trim());
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div style={{ background: '#00000088' }} className="absolute inset-0" />
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ background: T.surface, borderColor: T.border }}
        className="relative w-full max-w-sm rounded-xl border shadow-2xl pop"
      >
        <div style={{ borderColor: T.border }} className="flex items-center justify-between px-5 py-4 border-b">
          <div className="flex items-center gap-2">
            <div style={{ background: `${T.blue}1a`, borderColor: `${T.blue}44` }} className="p-1.5 rounded-md border">
              <Layers size={13} style={{ color: T.blue }} />
            </div>
            <span className="font-semibold text-[14px]">New Stage</span>
          </div>
          <button onClick={onClose} style={{ color: T.faint }} className="hover:text-white transition-colors">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-5">
          <div>
            <label style={{ color: T.muted }} className="text-[11px] font-medium mb-1.5 block">
              Stage name
            </label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. In Progress"
              style={{ background: T.surface2, borderColor: T.border, color: T.text, caretColor: T.mint }}
              className="w-full rounded-lg border px-3 py-2.5 text-[13px] outline-none focus:border-[var(--blue)] transition-colors placeholder:text-[var(--faint)]"
            />
          </div>

          {/* Quick suggestions */}
          <div>
            <div style={{ color: T.faint }} className="text-[10px] mb-2">Quick pick:</div>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTIONS.map(s => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setName(s)}
                  style={{
                    background: name === s ? `${T.blue}1a` : T.surface2,
                    borderColor: name === s ? `${T.blue}55` : T.border,
                    color: name === s ? T.blue : T.muted,
                  }}
                  className="text-[11px] px-2.5 py-1 rounded-md border transition-colors hover:border-[var(--faint)]"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              style={{ borderColor: T.border, color: T.muted }}
              className="flex-1 border rounded-lg py-2.5 text-[12px] hover:text-white hover:border-[var(--faint)] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !name.trim()}
              style={{ background: `${T.blue}1a`, color: T.blue, borderColor: `${T.blue}55` }}
              className="flex-1 border rounded-lg py-2.5 text-[12px] font-medium flex items-center justify-center gap-2 disabled:opacity-50 hover:bg-[rgba(122,166,247,0.2)] transition-colors"
            >
              {loading ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />}
              Add Stage
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Task Card ───────────────────────────────────────────────────────────────

function TaskCard({
  task,
  onClick,
  dragging,
  stageColor,
}: {
  task: TaskResponse;
  onClick: (t: TaskResponse) => void;
  dragging?: boolean;
  stageColor: string;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: 'task', task },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
  };

  const meta     = getPriorityMeta(task.priority);

  return (
    <div
      ref={setNodeRef}
      style={{
        ...style,
        background: T.surface2,
        borderColor: dragging ? T.mint : T.border,
      }}
      className={`rounded-lg border p-3 cursor-pointer transition-all group ${dragging ? 'shadow-2xl scale-105' : 'hover:border-[var(--faint)]'}`}
      onMouseEnter={(e) => !dragging && (e.currentTarget.style.borderColor = `color-mix(in srgb, ${stageColor} 35%, transparent)`)}
      onMouseLeave={(e) => !dragging && (e.currentTarget.style.borderColor = T.border)}
      onClick={() => onClick(task)}
      {...attributes}
      {...listeners}
    >
      {/* Priority indicator + drag handle */}
      <div className="flex items-center justify-between mb-2">
        <span
          style={{ color: meta.color, background: `${meta.color}1a`, borderColor: `${meta.color}33` }}
          className="text-[10px] px-2 py-0.5 rounded-full border font-medium"
        >
          {meta.emoji} {meta.label}
        </span>
        <GripVertical size={11} style={{ color: T.faint }} className="opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>

      {/* Title */}
      <div style={{ color: T.text }} className="text-[12px] font-medium leading-snug mb-2.5">{task.title}</div>

      {/* Footer */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5" title={`Created by ${task.createdByUsername}`}>
          <Avatar username={task.createdByUsername || '?'} size={18} />
        </div>
        <span style={{ color: T.faint }} className="text-[10px] flex items-center gap-1">
          <Clock size={9} /> {timeAgo(task.updatedAt)}
        </span>
      </div>
    </div>
  );
}

// ─── Stage Column ─────────────────────────────────────────────────────────────

function StageColumn({
  stage,
  tasks,
  color,
  onTaskClick,
  onAddTask,
  onDeleteStage,
}: {
  stage: StageResponse;
  tasks: TaskResponse[];
  color: string;
  onTaskClick: (task: TaskResponse) => void;
  onAddTask: (stageId: string) => void;
  onDeleteStage: (stageId: string) => void;
}) {
  const {
    attributes, listeners, setNodeRef: setColRef,
    transform, transition, isDragging,
  } = useSortable({ id: stage.id, data: { type: 'stage' } });

  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 };
  const taskIds = tasks.map(t => t.id);

  return (
    <div
      ref={setColRef}
      style={{ ...style, background: T.surface, borderColor: T.border, minWidth: 240, maxWidth: 280 }}
      className="flex-1 rounded-xl border flex flex-col h-full max-h-full"
    >
      {/* Column header */}
      <div
        {...attributes} {...listeners}
        style={{ borderColor: T.border }}
        className="px-3 py-2.5 border-b flex items-center gap-2 cursor-grab active:cursor-grabbing group select-none"
      >
        <div style={{ background: `${color}22`, borderColor: `${color}44` }} className="p-1 rounded border">
          <CircleDot size={10} style={{ color }} />
        </div>
        <span style={{ color: T.text }} className="text-[12px] font-semibold flex-1 truncate">{stage.stageName}</span>
        <span style={{ background: `${color}1a`, color, borderColor: `${color}33` }} className="text-[10px] px-1.5 py-0.5 rounded-full border font-medium">
          {tasks.length}
        </span>
        <button
          onClick={(e) => { e.stopPropagation(); onDeleteStage(stage.id); }}
          style={{ color: T.faint }}
          className="opacity-40 group-hover:opacity-100 transition-all hover:text-[var(--red)] hover:scale-110 ml-1 p-1 rounded hover:bg-[rgba(242,114,108,0.1)]"
          title="Delete stage"
        >
          <Trash2 size={16} />
        </button>
      </div>

      {/* Task list */}
      <div className="flex-1 overflow-y-auto scrollbar p-2.5 flex flex-col gap-2 min-h-[80px]">
        <SortableContext items={taskIds}>
          {tasks.map(task => (
            <TaskCard
              key={task.id}
              task={task}
              onClick={onTaskClick}
              stageColor={color}
            />
          ))}
        </SortableContext>
        {tasks.length === 0 && (
          <div
            style={{ borderColor: T.borderSoft, color: T.faint }}
            className="text-[11px] text-center py-5 border border-dashed rounded-lg"
          >
            No tasks yet
          </div>
        )}
      </div>

      {/* Add task button inside column */}
      <div style={{ borderColor: T.border }} className="border-t p-2">
        <button
          onClick={() => onAddTask(stage.id)}
          style={{ color: T.faint, borderColor: 'transparent' }}
          className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] hover:bg-[var(--surface2)] hover:text-white hover:border-[var(--border)] border transition-colors"
        >
          <Plus size={12} /> Add task
        </button>
      </div>
    </div>
  );
}

// ─── Task Detail Modal ───────────────────────────────────────────────────────

function TaskDetailModal({
  task,
  stages,
  onClose,
  onMove,
  onDelete,
  onUpdate,
}: {
  task: TaskResponse;
  stages: StageResponse[];
  onClose: () => void;
  onMove: (taskId: string, stageId: string) => void;
  onDelete: (taskId: string) => void;
  onUpdate: (taskId: string, updates: Partial<TaskResponse>) => Promise<void>;
}) {
  const [isEditing, setIsEditing]       = useState(false);
  const [editTitle, setEditTitle]       = useState(task.title);
  const [editDesc, setEditDesc]         = useState(task.description || '');
  const [editPriority, setEditPriority] = useState<Priority>(task.priority);
  const [saving, setSaving]             = useState(false);

  const meta     = getPriorityMeta(task.priority);
  const editMeta = getPriorityMeta(editPriority);
  const currentStage = stages.find(s => s.id === task.stageId);

  const handleSave = async () => {
    if (!editTitle.trim()) { toast.error('Title cannot be empty'); return; }
    setSaving(true);
    try {
      await onUpdate(task.id, { title: editTitle, description: editDesc, priority: editPriority });
      toast.success('Task saved');
      setIsEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setEditTitle(task.title);
    setEditDesc(task.description || '');
    setEditPriority(task.priority);
    setIsEditing(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div style={{ background: '#00000088' }} className="absolute inset-0" />
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ background: T.surface, borderColor: T.border }}
        className="relative w-full max-w-lg max-h-[90vh] rounded-xl border shadow-2xl pop flex flex-col overflow-hidden"
      >
        {/* ── Header ── */}
        <div style={{ borderColor: T.border }} className="flex items-center justify-between px-5 py-4 border-b shrink-0">
          <div className="flex items-center gap-2">
            <span
              style={{ color: meta.color, background: `${meta.color}1a`, borderColor: `${meta.color}33` }}
              className="text-[11px] px-2.5 py-1 rounded-full border font-medium"
            >
              {meta.emoji} {meta.label}
            </span>
            {currentStage && (
              <span style={{ color: T.faint }} className="text-[11px]">
                in <span style={{ color: T.muted }}>{currentStage.stageName}</span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span style={{ color: T.faint }} className="text-[10px] hidden sm:block">#{task.id.slice(0, 8)}</span>
            {!isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                style={{ color: T.blue, borderColor: `${T.blue}44`, background: `${T.blue}0d` }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-medium hover:bg-[rgba(122,166,247,0.15)] transition-colors"
              >
                <Flag size={12} /> Edit
              </button>
            )}
            <button onClick={onClose} style={{ color: T.faint }} className="hover:text-white transition-colors p-1">
              <X size={16} />
            </button>
          </div>
        </div>

        {/* ── Body ── */}
        <div className="flex-1 overflow-y-auto scrollbar p-5 flex flex-col gap-5">

          {isEditing ? (
            /* ═══════════ EDIT MODE ═══════════ */
            <>
              <div>
                <label style={{ color: T.faint }} className="text-[10px] uppercase tracking-wider mb-1.5 block">Title</label>
                <input
                  autoFocus
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  style={{ background: T.surface2, borderColor: T.border, color: T.text, caretColor: T.mint }}
                  className="w-full rounded-lg border px-3 py-2.5 text-[14px] font-semibold outline-none focus:border-[var(--mint)] transition-colors"
                />
              </div>

              <div>
                <label style={{ color: T.faint }} className="text-[10px] uppercase tracking-wider mb-1.5 block">Description</label>
                <textarea
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  rows={3}
                  placeholder="Add a description…"
                  style={{ background: T.surface2, borderColor: T.border, color: T.text, caretColor: T.mint }}
                  className="w-full rounded-lg border px-3 py-2.5 text-[12px] outline-none focus:border-[var(--faint)] transition-colors resize-none placeholder:text-[var(--faint)]"
                />
              </div>

              <div>
                <label style={{ color: T.faint }} className="text-[10px] uppercase tracking-wider mb-2 block">Priority</label>
                <PrioritySelector value={editPriority} onChange={setEditPriority} />
                {editPriority !== task.priority && (
                  <div style={{ color: editMeta.color }} className="text-[10px] mt-1.5 flex items-center gap-1">
                    Changed from {getPriorityMeta(task.priority).label} → {editMeta.label}
                  </div>
                )}
              </div>
            </>
          ) : (
            /* ═══════════ READ-ONLY VIEW ═══════════ */
            <>
              {/* Title */}
              <div>
                <div style={{ color: T.faint }} className="text-[10px] uppercase tracking-wider mb-1.5">Title</div>
                <div className="text-[16px] font-semibold leading-snug" style={{ color: T.text }}>{task.title}</div>
              </div>

              {/* Description */}
              <div>
                <div style={{ color: T.faint }} className="text-[10px] uppercase tracking-wider mb-1.5">Description</div>
                {task.description ? (
                  <div style={{ color: T.muted }} className="text-[13px] leading-relaxed whitespace-pre-wrap">{task.description}</div>
                ) : (
                  <div style={{ color: T.faint, borderColor: T.borderSoft }} className="text-[12px] italic border border-dashed rounded-lg px-3 py-2.5">
                    No description added yet
                  </div>
                )}
              </div>

              {/* Move to stage */}
              <div>
                <div style={{ color: T.faint }} className="text-[10px] uppercase tracking-wider mb-2">Move to stage</div>
                <div className="flex flex-wrap gap-1.5">
                  {stages.map((s, idx) => {
                    const color = STAGE_COLORS[idx % STAGE_COLORS.length];
                    const isActive = task.stageId === s.id;
                    return (
                      <button
                        key={s.id}
                        onClick={() => onMove(task.id, s.id)}
                        style={{
                          background: isActive ? `${color}1a` : T.surface2,
                          borderColor: isActive ? `${color}55` : T.border,
                          color: isActive ? color : T.muted,
                        }}
                        className="text-[11px] px-3 py-1.5 rounded-lg border transition-colors hover:border-[var(--faint)] font-medium"
                      >
                        {isActive && '✓ '}{s.stageName}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* Meta info — always visible */}
          <div style={{ borderColor: T.border }} className="border rounded-lg p-3 grid grid-cols-2 gap-3 text-[11px]">
            <div>
              <div style={{ color: T.faint }} className="text-[10px] mb-1">Created by</div>
              <div className="flex items-center gap-1.5" title={`ID: ${task.createdById}`}>
                <Avatar username={task.createdByUsername || '?'} size={18} />
                <span style={{ color: T.muted }}>{task.createdByUsername || 'Unknown'}</span>
              </div>
            </div>
            <div>
              <div style={{ color: T.faint }} className="text-[10px] mb-1">Last updated</div>
              <div style={{ color: T.muted }}>{timeAgo(task.updatedAt)} ago</div>
            </div>
          </div>
        </div>

        {/* ── Footer ── */}
        <div style={{ borderColor: T.border }} className="border-t p-4 flex gap-2 shrink-0">
          {isEditing ? (
            /* Edit mode footer */
            <>
              <button
                onClick={handleCancelEdit}
                style={{ borderColor: T.border, color: T.muted }}
                className="flex-1 border rounded-lg px-4 py-2.5 text-[12px] hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                style={{ background: `${T.mint}1a`, color: T.mint, borderColor: `${T.mint}55` }}
                className="flex-1 border rounded-lg px-4 py-2.5 text-[12px] font-semibold flex items-center justify-center gap-2 hover:bg-[rgba(110,231,183,0.2)] transition-colors disabled:opacity-50"
              >
                {saving ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}
                Save changes
              </button>
            </>
          ) : (
            /* View mode footer */
            <>
              <button
                onClick={() => onDelete(task.id)}
                style={{ color: T.red, borderColor: `${T.red}33` }}
                className="border rounded-lg px-3 py-2.5 text-[12px] flex items-center gap-1.5 hover:bg-[rgba(242,114,108,0.08)] transition-colors"
              >
                <Trash2 size={13} /> Delete
              </button>
              <div className="flex-1" />
              <button
                onClick={onClose}
                style={{ borderColor: T.border, color: T.muted }}
                className="border rounded-lg px-4 py-2.5 text-[12px] hover:text-white transition-colors"
              >
                Close
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Add Member Modal ─────────────────────────────────────────────────────────

function AddMemberModal({
  projectId,
  companyId,
  existingMembers,
  onClose,
  onAdded,
}: {
  projectId: string;
  companyId: string;
  existingMembers: ProjectMemberResponse[];
  onClose: () => void;
  onAdded: (member: ProjectMemberResponse) => void;
}) {
  const [members, setMembers] = useState<RoleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState<string | null>(null);

  useEffect(() => {
    companyApi.getMembers(companyId)
      .then(res => setMembers(res))
      .catch(e => toast.error(getErrorMessage(e)))
      .finally(() => setLoading(false));
  }, [companyId]);

  const handleAdd = async (userId: string) => {
    setAddingId(userId);
    try {
      const res = await projectMemberApi.add(projectId, { userId });
      onAdded(res);
      toast.success('Member added to project');
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setAddingId(null);
    }
  };

  const existingIds = new Set(existingMembers.map(m => m.userId));
  const availableMembers = members.filter(m => !existingIds.has(m.userId));

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" onClick={onClose}>
      <div style={{ background: '#00000088' }} className="absolute inset-0" />
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ background: T.surface, borderColor: T.border }}
        className="relative w-full max-w-sm rounded-xl border shadow-2xl pop flex flex-col max-h-[80vh]"
      >
        <div style={{ borderColor: T.border }} className="flex items-center justify-between px-5 py-4 border-b">
          <div className="flex items-center gap-2">
            <div style={{ background: `${T.blue}1a`, borderColor: `${T.blue}44` }} className="p-1.5 rounded-md border">
              <UserPlus size={13} style={{ color: T.blue }} />
            </div>
            <span className="font-semibold text-[14px]">Add Member</span>
          </div>
          <button onClick={onClose} style={{ color: T.faint }} className="hover:text-white transition-colors">
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar p-2">
          {loading ? (
            <div className="p-4 text-center text-[12px]" style={{ color: T.muted }}>Loading company members...</div>
          ) : availableMembers.length === 0 ? (
            <div className="p-6 text-center text-[12px] flex flex-col gap-2 items-center" style={{ color: T.muted }}>
              <div style={{ color: T.faint }}>-- No more members to add --</div>
              <div>Everyone in the workspace is already in this project.</div>
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {availableMembers.map(m => (
                <div key={m.userId} style={{ background: 'transparent' }} className="flex items-center justify-between p-3 rounded-lg hover:bg-[var(--surface2)] transition-colors">
                  <div className="flex items-center gap-3">
                    <Avatar username={m.username} size={32} />
                    <div>
                      <div className="text-[13px] font-medium">{m.username}</div>
                      <div className="text-[11px]" style={{ color: T.faint }}>{m.jobPosition}</div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleAdd(m.userId)}
                    disabled={addingId === m.userId}
                    style={{ background: `${T.mint}1a`, color: T.mint, borderColor: `${T.mint}44` }}
                    className="border rounded text-[11px] px-3 py-1.5 hover:bg-[rgba(110,231,183,0.15)] disabled:opacity-50 min-w-[50px] flex justify-center"
                  >
                    {addingId === m.userId ? <Loader2 size={12} className="animate-spin" /> : 'Add'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main Board Page ──────────────────────────────────────────────────────────

export function BoardPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { activeProject } = useAppStore();

  const [stages, setStages]   = useState<StageResponse[]>([]);
  const [tasks, setTasks]     = useState<TaskResponse[]>([]);
  const [members, setMembers] = useState<ProjectMemberResponse[]>([]);
  const [loadingBoard, setLoadingBoard] = useState(true);

  const [activeId, setActiveId]         = useState<string | null>(null);
  const [activeTask, setActiveTask]     = useState<TaskResponse | null>(null);
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [showCreateStage, setShowCreateStage] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [createTaskStageId, setCreateTaskStageId] = useState('');

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const load = useCallback(async () => {
    if (!projectId) return;
    try {
      const [stageData, taskData, memberData] = await Promise.all([
        stageApi.list(projectId),
        taskApi.getAll(projectId),
        projectMemberApi.list(projectId),
      ]);
      setStages(stageData.sort((a, b) => a.orderIndex - b.orderIndex));
      setTasks(taskData);
      setMembers(memberData);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoadingBoard(false);
    }
  }, [projectId]);

  useEffect(() => { load(); }, [load]);

  // ── Drag handlers ────────────────────────────────────────────────────────

  const handleDragStart = (e: DragStartEvent) => setActiveId(e.active.id as string);

  const handleDragEnd = async (e: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = e;
    if (!over || active.id === over.id) return;

    const activeData = active.data.current;
    const overData   = over.data.current;

    if (activeData?.type === 'stage') {
      const oldIdx = stages.findIndex(s => s.id === active.id);
      const newIdx = stages.findIndex(s => s.id === over.id);
      if (oldIdx !== newIdx) {
        setStages(arrayMove(stages, oldIdx, newIdx));
        // Silently attempt to persist the new order; no error shown if it fails
        stageApi.reorder(projectId!, active.id as string, { newOrderIndex: newIdx }).catch(() => {});
      }
    } else if (activeData?.type === 'task') {
      const task = activeData.task as TaskResponse;
      const newStageId = overData?.type === 'stage'
        ? (over.id as string)
        : (tasks.find(t => t.id === over.id)?.stageId ?? task.stageId);

      if (task.stageId !== newStageId) {
        setTasks(prev => prev.map(t => t.id === task.id ? { ...t, stageId: newStageId } : t));
        try {
          await taskApi.update(projectId!, task.id, {
            title: task.title, description: task.description,
            priority: task.priority, stageId: newStageId,
          });
        } catch { load(); }
      }
    }
  };

  // ── Actions ──────────────────────────────────────────────────────────────

  const handleCreateTask = async (title: string, description: string, priority: Priority, stageId: string) => {
    const t = await taskApi.create(projectId!, { title, description, priority, stageId });
    setTasks(prev => [t, ...prev]);
    toast.success('Task created!');
  };

  const handleCreateStage = async (name: string) => {
    const s = await stageApi.create(projectId!, { stageName: name });
    setStages(prev => [...prev, s]);
    toast.success(`Stage "${name}" added`);
  };

  const handleDeleteStage = async (stageId: string) => {
    const stage = stages.find(s => s.id === stageId);
    if (tasks.some(t => t.stageId === stageId)) {
      toast.error(`Move all tasks out of "${stage?.stageName}" first`);
      return;
    }
    try {
      await stageApi.delete(projectId!, stageId);
      setStages(prev => prev.filter(s => s.id !== stageId));
      toast.success(`Stage "${stage?.stageName}" deleted`);
    } catch (e) { toast.error(getErrorMessage(e)); }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await taskApi.delete(projectId!, taskId);
      setTasks(prev => prev.filter(t => t.id !== taskId));
      setActiveTask(null);
      toast.success('Task deleted');
    } catch (e) { toast.error(getErrorMessage(e)); }
  };

  const handleMoveTask = async (taskId: string, newStageId: string) => {
    const t = tasks.find(x => x.id === taskId);
    if (!t) return;
    setTasks(prev => prev.map(x => x.id === taskId ? { ...x, stageId: newStageId } : x));
    setActiveTask(prev => prev?.id === taskId ? { ...prev, stageId: newStageId } : prev);
    try {
      await taskApi.update(projectId!, taskId, {
        title: t.title, description: t.description, priority: t.priority, stageId: newStageId,
      });
    } catch { load(); }
  };

  const handleUpdateTask = async (taskId: string, updates: Partial<TaskResponse>) => {
    const t = tasks.find(x => x.id === taskId);
    if (!t) return;
    const updated = { ...t, ...updates };
    setTasks(prev => prev.map(x => x.id === taskId ? updated : x));
    setActiveTask(updated);
    await taskApi.update(projectId!, taskId, {
      title: updated.title, description: updated.description,
      priority: updated.priority, stageId: updated.stageId,
    });
  };

  const draggedTask  = activeId ? tasks.find(t => t.id === activeId) : null;
  const draggedStage = activeId && !draggedTask ? stages.find(s => s.id === activeId) : null;
  const stageIds     = stages.map(s => s.id);

  return (
    <div className="flex-1 flex flex-col min-h-0 w-full">
      {/* ── Board Header ── */}
      <div style={{ borderColor: T.border }} className="px-4 py-3 border-b shrink-0">
        {/* Row 1: title + action buttons */}
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[14px] font-semibold truncate">{activeProject?.projectName || 'Project Board'}</div>
            <div style={{ color: T.faint }} className="text-[11px] hidden sm:block">
              {stages.length} stages · {tasks.length} tasks
            </div>
          </div>

          {/* Action buttons — always visible */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Member stack — hidden on very small screens */}
            <div className="hidden sm:flex items-center -space-x-1.5 mr-1">
              {members.slice(0, 4).map(m => <Avatar key={m.userId} username={m.username} size={24} />)}
              {members.length > 4 && (
                <div style={{ background: T.border, color: T.muted, width: 24, height: 24, fontSize: 9 }}
                  className="rounded-md flex items-center justify-center font-bold">
                  +{members.length - 4}
                </div>
              )}
              {activeProject && (
                <button
                  onClick={() => setShowAddMember(true)}
                  style={{ background: T.surface2, borderColor: T.border, color: T.muted, zIndex: 10 }}
                  className="w-6 h-6 rounded-full border flex items-center justify-center hover:text-[var(--mint)] hover:border-[var(--mint)] transition-colors ml-2 shadow-sm relative"
                  title="Add Member"
                >
                  <Plus size={12} />
                </button>
              )}
            </div>

            {/* Add Stage */}
            <button
              onClick={() => setShowCreateStage(true)}
              style={{ color: T.blue, borderColor: `${T.blue}44`, background: `${T.blue}0d` }}
              className="flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg border text-[12px] sm:text-[11px] font-medium hover:bg-[rgba(122,166,247,0.15)] transition-colors"
            >
              <Layers size={14} />
              <span className="hidden sm:inline">Add Stage</span>
              <span className="sm:hidden">Stage</span>
            </button>

            {/* Add Task */}
            <button
              onClick={() => { setCreateTaskStageId(stages[0]?.id ?? ''); setShowCreateTask(true); }}
              disabled={stages.length === 0}
              style={{ color: T.mint, borderColor: `${T.mint}44`, background: `${T.mint}0d` }}
              className="flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg border text-[12px] sm:text-[11px] font-medium hover:bg-[rgba(110,231,183,0.15)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              title={stages.length === 0 ? 'Create a stage first' : ''}
            >
              <Plus size={14} />
              <span className="hidden sm:inline">New Task</span>
              <span className="sm:hidden">Task</span>
            </button>
          </div>
        </div>

        {/* Row 2 on mobile: stats + members */}
        <div className="flex sm:hidden items-center justify-between mt-2">
          <span style={{ color: T.faint }} className="text-[11px]">
            {stages.length} stages · {tasks.length} tasks
          </span>
          <div className="flex -space-x-1">
            {members.slice(0, 4).map(m => <Avatar key={m.userId} username={m.username} size={20} />)}
            {members.length > 4 && (
              <div style={{ background: T.border, color: T.muted, width: 20, height: 20, fontSize: 8 }}
                className="rounded-md flex items-center justify-center font-bold">
                +{members.length - 4}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Board Body ── */}
      <div className="flex-1 min-h-0 overflow-x-auto scrollbar p-4">
        {loadingBoard ? (
          <div className="flex gap-3 h-full">
            {[1, 2, 3].map(i => (
              <div key={i} style={{ background: T.surface, borderColor: T.border, minWidth: 240 }}
                className="flex-1 rounded-xl border p-3">
                <div className="skeleton h-4 w-2/3 mb-4" />
                {[1, 2, 3].map(j => (
                  <div key={j} style={{ background: T.surface2 }} className="rounded-lg p-3 mb-2">
                    <div className="skeleton h-3 w-1/3 mb-2" />
                    <div className="skeleton h-3 w-full mb-1" />
                    <div className="skeleton h-3 w-4/5" />
                  </div>
                ))}
              </div>
            ))}
          </div>
        ) : stages.length === 0 ? (
          /* ── Empty State ── */
          <div className="h-full flex flex-col items-center justify-center text-center">
            <div style={{ background: T.surface, borderColor: T.border }}
              className="border rounded-2xl p-10 max-w-sm">
              <Layers size={36} style={{ color: T.faint }} className="mx-auto mb-4 opacity-60" />
              <div className="font-semibold text-[15px] mb-2">No stages yet</div>
              <div style={{ color: T.muted }} className="text-[12px] mb-5 leading-relaxed">
                Stages are columns on your board (like "To Do", "In Progress", "Done").
                Add your first stage to get started.
              </div>
              <button
                onClick={() => setShowCreateStage(true)}
                style={{ background: `${T.blue}1a`, color: T.blue, borderColor: `${T.blue}55` }}
                className="border rounded-xl px-5 py-2.5 text-[12px] font-medium flex items-center gap-2 mx-auto hover:bg-[rgba(122,166,247,0.2)] transition-colors"
              >
                <Plus size={14} /> Create your first stage
              </button>
            </div>
          </div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
            <SortableContext items={stageIds} strategy={horizontalListSortingStrategy}>
              <div className="flex gap-3 h-full" style={{ minWidth: stages.length * 260 }}>
                {stages.map((stage, idx) => (
                  <StageColumn
                    key={stage.id}
                    stage={stage}
                    color={STAGE_COLORS[idx % STAGE_COLORS.length]}
                    tasks={tasks.filter(t => t.stageId === stage.id)}
                    onTaskClick={setActiveTask}
                    onAddTask={(sid) => { setCreateTaskStageId(sid); setShowCreateTask(true); }}
                    onDeleteStage={handleDeleteStage}
                  />
                ))}
              </div>
            </SortableContext>
            <DragOverlay>
              {draggedTask && (
                <TaskCard task={draggedTask} onClick={() => {}} dragging stageColor={T.mint} />
              )}
              {draggedStage && (
                <div className="w-[240px] h-[80px] rounded-xl border-2"
                  style={{ borderColor: T.mint, background: T.surface }} />
              )}
            </DragOverlay>
          </DndContext>
        )}
      </div>

      {/* ── Modals ── */}
      {showCreateStage && (
        <CreateStageModal
          onClose={() => setShowCreateStage(false)}
          onCreate={handleCreateStage}
        />
      )}

      {showCreateTask && stages.length > 0 && (
        <CreateTaskModal
          stages={stages}
          defaultStageId={createTaskStageId}
          onClose={() => setShowCreateTask(false)}
          onCreate={handleCreateTask}
        />
      )}

      {activeTask && (
        <TaskDetailModal
          task={activeTask}
          stages={stages}
          onClose={() => setActiveTask(null)}
          onMove={handleMoveTask}
          onDelete={handleDeleteTask}
          onUpdate={handleUpdateTask}
        />
      )}

      {showAddMember && activeProject && (
        <AddMemberModal
          projectId={activeProject.id}
          companyId={activeProject.companyId}
          existingMembers={members}
          onClose={() => setShowAddMember(false)}
          onAdded={(m) => setMembers(prev => [...prev, m])}
        />
      )}
    </div>
  );
}

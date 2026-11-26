import { Link } from "react-router-dom";
import { TYPE_META, whenLabel } from "./data";

// One row from the Figma "Notifications" panel: unread rows sit on the
// primary-1 tint with an amber icon, read ones on white with a blue tile.
function NotificationItem({ item, onOpen }) {
  const meta = TYPE_META[item.type] ?? TYPE_META.order;
  const Icon = meta.icon;
  return (
    <Link
      to={item.link}
      onClick={() => onOpen(item)}
      className={`flex items-start gap-4 rounded-[2px] p-2 transition-colors ${item.read ? "hover:bg-[#fcfcfc]" : "bg-[#faf4eb] hover:bg-[#f6ecdc]"}`}
    >
      <span
        className={`flex size-7 shrink-0 items-center justify-center ${item.read ? "bg-[#eff8ff] text-[#2e90fa]" : "bg-[#faf4eb] text-(--primary-color)"}`}
        aria-hidden="true"
      >
        <Icon className="size-[21px]" strokeWidth={1.5} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1 leading-[1.4]">
        <span className="flex min-w-0 flex-col text-[12px]">
          <span className="truncate font-semibold text-[#575f71]">
            {!item.read && <span className="sr-only">Unread: </span>}
            {item.title}
          </span>
          <span className="truncate font-medium text-[#828a9b]">{item.body}</span>
        </span>
        <span className="text-[10px] font-medium text-[#828a9b] italic">{whenLabel(item.created_at)}</span>
      </span>
      {!item.read && <span className="mt-1 size-2 shrink-0 rounded-full bg-(--primary-color)" aria-hidden="true" />}
    </Link>
  );
}

export default NotificationItem;

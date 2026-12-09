import ChatInput from "../components/ChatInput";
import ChatWindow from "../components/ChatWindow";
import Home from "./Home";

export default function Chat({ chat }) {
  const has = !!chat.active?.messages.length;
  const onError = (m) => chat.notify(m, "error");
  return (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto" data-scroll>
        {has ? <ChatWindow chat={chat} />
          : <Home onPick={(p) => chat.send(p)} onPhoto={(img) => chat.send("", img)} onError={onError} settings={chat.settings} />}
      </div>
      <ChatInput onSend={chat.send} busy={chat.busy} onStop={chat.stop} onReset={has ? chat.resetChat : null} onError={onError} />
    </div>
  );
}

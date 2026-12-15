import { apiRoutes } from "@/contract"
import { api } from "@/services/api"
import useTripDetailsStore from "@/store/useTripDetails"
import { useEffect, useRef, useState } from "react"
import { onSocketEvent, socket } from "@/lib/socket"
import { useDiscussionStore } from "@/store/useDiscussionStore"
import useAuthStore from "@/store/useAuthStore"

const useDiscussion = () => {
  const currentUser = useAuthStore((s) => s.backendUser);
  const [inputText, setInputText] = useState("")
  const tripId = useTripDetailsStore((s) => s.selectedTripId)
  
  const { messages, setMessages, addMessage, typingUsers, updateTypingStatus } = useDiscussionStore();
  const scrollRef = useRef<HTMLDivElement>(null);

  // Use this to let TS determine if it's a number (browser) or object (Node)
const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
const [isTyping, setIsTyping] = useState(false);

const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
  const value = e.target.value;
  setInputText(value);

  if (!currentUser) return;

  // 1. If not already marked as typing, tell the server
  if (!isTyping && value.length > 0) {
    setIsTyping(true);
    socket.emit("typing_start", { tripId, userName: currentUser.name });
  }

  // 2. Clear existing timer whenever the user types
  if (typingTimeoutRef.current) {
    clearTimeout(typingTimeoutRef.current);
  }

  // 3. Set a new timer. If it finishes, the user has "stopped"
  typingTimeoutRef.current = setTimeout(() => {
    if (isTyping || value.length === 0) {
      socket.emit("typing_stop", { tripId });
      setIsTyping(false);
    }
  }, 2500); // 2.5 seconds of inactivity = stop
};

// Also update handleSendMessage to clear the status immediately
const handleSendMessage = async () => {
  if (!inputText.trim()) return;
  try {
    await api.call(apiRoutes.discussion.send, { body: { tripId, text: inputText } });
    setInputText("");
    
    // Clear typing status immediately on send
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    socket.emit("typing_stop", { tripId });
    setIsTyping(false);
    
  } catch (e) {
    console.error(e);
  }
};

  // 1. Fetch History & Setup Sockets
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await api.call(apiRoutes.discussion.list, { params: { tripId } });
        setMessages(res.data);
      } catch (e) {
        console.error(e);
      }
    };

    if (tripId) fetchHistory();

    const offMessage = onSocketEvent("new_discussion_message", (msg) => addMessage(msg));
    const offTyping = onSocketEvent("user_typing", ({ userName, isTyping }) => updateTypingStatus(userName, isTyping));

    return () => {
      offMessage();
      offTyping();
    };
  }, [tripId]);

  // 2. Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, typingUsers]);

  return {
    inputText,
    setInputText,
    handleSendMessage,
    handleTyping,
    currentUser,
    messages,
    scrollRef,
    typingUsers,
    tripId,

  }
}

export default useDiscussion

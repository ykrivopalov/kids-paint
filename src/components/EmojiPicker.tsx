const EMOJI_LIST: readonly string[] = [
    '😀', '😂', '🥰', '😎', '🤩', '😜', '🥳', '😺',
    '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '💖',
    '⭐', '🌟', '✨', '💫', '🔥', '💥', '❄️', '🌈',
    '🌸', '🌺', '🌻', '🌹', '🍀', '🌴', '🌵', '🍄',
    '🦋', '🐝', '🐞', '🐸', '🐱', '🐶', '🐰', '🐼',
    '🦄', '🐉', '🦖', '🐙', '🐬', '🦀', '🐠', '🐢',
    '🍎', '🍓', '🍉', '🍕', '🍩', '🧁', '🍦', '🍭',
    '⚽', '🏀', '🎾', '🎯', '🎮', '🎸', '🎨', '🎭',
    '🚀', '✈️', '🚗', '🚂', '⛵', '🎠', '🏰', '🎪',
    '👑', '💎', '🎀', '🎈', '🎉', '🎊', '🪅', '🧸',
    '👽', '🤖', '👻', '💩', '🎃', '☠️', '👾', '🧲',
];

interface EmojiPickerProps {
    activeEmoji: string;
    onSelect: (emoji: string) => void;
}

const EmojiPicker = ({ activeEmoji, onSelect }: EmojiPickerProps) => {
    return (
        <div className="emoji-picker">
            <div className="emoji-list">
                {EMOJI_LIST.map((emoji) => (
                    <button
                        key={emoji}
                        className={`emoji-btn ${activeEmoji === emoji ? 'selected' : ''}`}
                        onClick={() => onSelect(emoji)}
                        title={emoji}
                    >
                        {emoji}
                    </button>
                ))}
            </div>
        </div>
    );
};

export default EmojiPicker;

"""Run one repository test fixture in a 40x6 disposable terminal Vim."""
import fcntl
import json
import os
from pathlib import Path
import pty
import struct
import subprocess
import sys
import tempfile
import termios


def observe(fixture):
    lines, point, keys = fixture
    special = {"Enter": "CR", "Escape": "Esc", "Backspace": "BS"}
    sequence = ""
    for key in keys:
        if key in special:
            sequence += r"\<" + special[key] + ">"
        elif key.startswith("Ctrl-"):
            sequence += r"\<C-" + key[5:] + ">"
        else:
            sequence += key.replace("\\", "\\\\").replace('"', r'\"')
    row, col = point
    with tempfile.TemporaryDirectory() as directory:
        root = Path(directory)
        (root / "note").write_text("\n".join(lines) + "\n", encoding="ascii")
        (root / "observe.vim").write_text(f"""
set laststatus=0 noruler noshowcmd cmdheight=1 nowrap nofoldenable scrolloff=0
set nonumber signcolumn=no foldcolumn=0 startofline selection=inclusive virtualedit=
set backspace=indent,eol noautoindent expandtab shiftwidth=2 shiftround
set wrapscan noincsearch noignorecase undolevels=1000 cpoptions-=u
function! Observe(timer)
  call cursor({row + 1}, 1)
  normal! 0
  if {col} > 0
    execute 'normal! {col}l'
  endif
  call feedkeys("{sequence}", 'nxt')
  redraw!
  let result = [getline(1,'$'), line('.')-1, col('.')-1, line('w0')-1, line('w$'), &modified, &number]
  call writefile([json_encode(result)], 'result')
  qa!
endfunction
autocmd VimEnter * call timer_start(1,'Observe')
""", encoding="ascii")
        master, slave = pty.openpty()
        try:
            fcntl.ioctl(slave, termios.TIOCSWINSZ, struct.pack("HHHH", 6, 40, 0, 0))
            subprocess.run(["vim", "-N", "-Nu", "NONE", "-i", "NONE", "-n",
                            "--cmd", "set nomodeline", "-S", "observe.vim", "note"],
                           cwd=root, stdin=slave, stdout=slave, stderr=slave,
                           timeout=5, check=True)
            return json.loads((root / "result").read_text())
        finally:
            os.close(master)
            os.close(slave)


if __name__ == "__main__":
    print(json.dumps(observe(json.load(sys.stdin))))

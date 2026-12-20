"""Rebuild the offline opening table. Requires python-chess (chess==1.11.2)."""
import argparse
import csv
import hashlib
from pathlib import Path
import re
from urllib.request import urlopen
import chess

HERE = Path(__file__).resolve().parent
REV = '48a8c0e733facfdc9a3723fe882e51ec28014074'
HASHES = [
    '3282e4c9155289a29224f9a85fba0decb46efa35c2fa5e39662d2ac48fb0f793',
    '2744a3890879bd9dce79093147fe5b6c3a9d9d42a3388af698e67b6829be1c48',
    '447bbd4b15d68067b150faf12bf66aa14b18582cf80d736aaa7c0081131806ef',
    '1cf4057a8aece94f27bb3f278ad410ee2844831a642364eeceaafa091dbcceda',
    '48c6f6645b031a5937c8386839debab0e2e48837251687ba1afb6369677f8546',
]


def get_source(filename, sha, directory):
    if directory:
        raw = (directory / filename).read_bytes()
    else:
        address = f'https://raw.githubusercontent.com/lichess-org/chess-openings/{REV}/{filename}'
        with urlopen(address, timeout=30) as response:
            raw = response.read()
    if hashlib.sha256(raw).hexdigest() != sha:
        raise ValueError(f'Unexpected source digest for {filename}')
    return csv.DictReader(raw.decode().splitlines(), delimiter='\t')


def pairs(filename):
    return dict(line.split('\t', 1) for line in (HERE/filename).read_text().splitlines() if line)


def epd(moves):
    board = chess.Board()
    for move in moves:
        board.push_san(move)
    return board.epd(en_passant='legal')


def generate(directory):
    families = pairs('families.tsv')
    entries = {}
    seen = set()
    for volume, sha in zip('abcde', HASHES):
        for row in get_source(volume + '.tsv', sha, directory):
            name, _, line = row['name'].partition(': ')
            seen.add(name)
            moves = [m for m in row['pgn'].split() if not m.endswith('.')]
            position = epd(moves)
            if position in entries:
                raise ValueError('Two names share a position')
            title = families[name]
            if moves == ['e4', 'e5']:
                title = 'Offenes Spiel'
            if moves == ['d4', 'd5']:
                title = 'Geschlossenes Spiel'
            entries[position] = '\t'.join([position, row['eco'], title] + ([line] if line else []))
    if len(entries) != 3865 or seen != set(families):
        raise ValueError('Incomplete table')
    text = '\n'.join(entries[k] for k in sorted(entries))
    if '<' in text or '>' in text:
        raise ValueError('Unexpected markup')
    return text


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--data-dir', type=Path, help='Use a local copy of a.tsv through e.tsv')
    cli.add_argument('--check', action='store_true')
    cli.add_argument('--output', type=Path, help='Write only the table')
    args = cli.parse_args()
    table = generate(args.data_dir)
    if args.output:
        args.output.write_text(table)
    else:
        file = HERE.parents[1] / 'index.html'
        html = file.read_text()
        updated, count = re.subn(r'(<script type="text/plain" id="opening-book">).*?(</script>)',
                                  lambda m: m[1] + '\n' + table + '\n' + m[2], html, flags=re.S)
        if count != 1:
            raise ValueError('Opening book not found')
        if args.check:
            if updated != html:
                raise ValueError('Embedded opening book differs')
        else:
            file.write_text(updated)
    print('3865 positions', hashlib.sha256(table.encode()).hexdigest())

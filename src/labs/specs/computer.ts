import { lab } from '../engine';

const ip = (n: number) => [24, 16, 8, 0].map(s => (n >>> s) & 255).join('.');

export default [
  lab('ip-subnetting', 'IPv4 Subnet Calculator', 'Intermediate', 'Networking, Subnet, CIDR', 'Split a network with different prefix lengths.',
    ['o|Third octet||0|255|1|10', 'h|Fourth octet||0|255|1|130', 'p|Prefix length||16|30|1|26'],
    ({ o, h, p }) => { const addr = ((192 << 24) | (168 << 16) | (o << 8) | h) >>> 0, mask = (0xffffffff << (32 - p)) >>> 0, net = (addr & mask) >>> 0; return [['Usable hosts', 2 ** (32 - p) - 2, ''], ['Address', ip(addr), ''], ['Subnet mask', ip(mask), ''], ['Network address', ip(net), ''], ['Broadcast address', ip((net | ~mask) >>> 0), '']]; },
    ['p', 0], 'To compute subnet masks, network and broadcast addresses.', 'A /p prefix keeps p network bits and leaves 32 − p host bits. Usable hosts are 2^(32−p) − 2, since the network and broadcast addresses are reserved. Addresses here start 192.168.'),
  lab('data-transfer', 'Download Time and Bandwidth', 'Foundation', 'Networking, Bandwidth, Latency', 'Bits, bytes and how long a file takes.',
    ['s|File size|GB|0.1|100|0.1|4', 'b|Link speed|Mbps|1|1000|1|100', 'eff|Protocol efficiency|%|50|100|1|94'],
    ({ s, b, eff }) => [['Transfer time', s * 8000 / (b * eff / 100), 's'], ['Effective rate', b * eff / 100 / 8, 'MB/s']],
    ['b', 0], 'To relate file size, bandwidth and transfer time.', 'Link speeds are in bits per second and file sizes in bytes: time = size × 8 / rate. Decimal units are used (1 GB = 8000 Mb).'),
  lab('amdahls-law', 'Amdahl’s Law', 'Advanced', 'Parallel computing, Speedup, Architecture', 'Why more cores stop helping.',
    ['p|Parallel fraction|%|0|99|1|90', 'n|Processors||1|256|1|16'],
    ({ p, n }) => { const f = p / 100, S = 1 / ((1 - f) + f / n); return [['Speedup', S, '×'], ['Efficiency', S / n * 100, '%'], ['Maximum possible speedup', 1 / (1 - f), '×']]; },
    ['n', 0], 'To study the limit of parallel speedup.', 'Speedup S = 1/((1 − p) + p/n). However many processors are added, S cannot exceed 1/(1 − p).'),
  lab('password-entropy', 'Password Strength and Entropy', 'Foundation', 'Cybersecurity, Entropy, Passwords', 'Length beats complexity.',
    ['L|Length|characters|4|24|1|10', 'N|Character set size||10|94|1|62', 'g|Guesses per second as 10 to the power||3|12|1|9'],
    ({ L, N, g }) => { const bits = L * Math.log2(N); return [['Entropy', bits, 'bits'], ['Average crack time', 2 ** (bits - 1) / 10 ** g / 31557600, 'years'], ['Possible passwords', N ** L, '']]; },
    ['L', 0], 'To understand how length and alphabet affect password strength.', 'For a randomly chosen password, entropy H = L·log₂N bits. Human-chosen passwords are far weaker than this figure suggests. Digits give N = 10, letters and digits 62, printable ASCII 94.'),
  lab('shannon-capacity', 'Shannon Channel Capacity', 'Advanced', 'Information theory, Communication, SNR', 'The speed limit of a noisy channel.',
    ['B|Bandwidth|MHz|0.1|200|0.1|20', 'snr|Signal to noise ratio|dB|-10|50|1|25'],
    ({ B, snr }) => { const C = B * Math.log2(1 + 10 ** (snr / 10)); return [['Capacity', C, 'Mbps'], ['Spectral efficiency', C / B, 'bit/s/Hz']]; },
    ['snr', 0], 'To study the Shannon–Hartley theorem.', 'C = B·log₂(1 + S/N), where S/N = 10^(dB/10). No coding scheme can transmit reliably faster than C.'),
  lab('disk-access', 'Hard Disk Access Time', 'Intermediate', 'Operating systems, Storage, Latency', 'Why random reads are slow on spinning disks.',
    ['seek|Average seek time|ms|1|20|0.5|9', 'rpm|Spindle speed|rpm|4200|15000|600|7200', 'kb|Block size|KB|4|4096|4|64', 'tr|Transfer rate|MB/s|50|300|10|150'],
    ({ seek, rpm, kb, tr }) => { const rot = 30000 / rpm, x = kb / 1000 / tr * 1000; return [['Access time', seek + rot + x, 'ms'], ['Rotational latency', rot, 'ms'], ['Transfer time', x, 'ms'], ['Random throughput', kb / (seek + rot + x), 'MB/s']]; },
    ['kb', 3], 'To analyse the components of disk access time.', 'Access time = seek + rotational latency + transfer. Average rotational latency is half a revolution, 30 000/RPM ms.'),
];

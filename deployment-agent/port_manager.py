import socket

class PortManager:
    def __init__(self, start_port: int = 3100, end_port: int = 3200):
        self.start_port = start_port
        self.end_port = end_port

    def is_port_available(self, port: int) -> bool:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            try:
                s.bind(('127.0.0.1', port))
                return True
            except OSError:
                return False

    def find_free_port(self) -> int:
        for port in range(self.start_port, self.end_port):
            if self.is_port_available(port):
                return port
        raise RuntimeError("No available port in the designated range")

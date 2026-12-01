import subprocess, sys, time, os
os.chdir('C:\\Users\\Tshewang Dorji\\Project\\new')
proc = subprocess.Popen([sys.executable, '-m', 'streamlit', 'run', 'app.py', '--server.port', '8524', '--server.headless', 'true'], stdout=subprocess.PIPE, stderr=subprocess.PIPE)
time.sleep(8)
print('Started with PID:', proc.pid)
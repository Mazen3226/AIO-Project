const st = context.get('st');
if (st) {
    st.sim = null;
    if (st.port) { try { st.port.close(); } catch (e) { } }
}
const udpSock = context.get('udpSock');
if (udpSock) { try { udpSock.close(); } catch (e) { } }
clearInterval(context.get('simTimer'));
context.set('st', undefined);
context.set('udpSock', undefined);

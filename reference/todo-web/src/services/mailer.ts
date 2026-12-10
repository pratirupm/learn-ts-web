export type Mail = {
  to: string;
  subject: string;
  text: string;
};

export type Mailer = {
  send(message: Mail): Promise<void>;
};

export class ConsoleMailer implements Mailer {
  constructor(private readonly showBody = true) {}

  async send(message: Mail): Promise<void> {
    console.log(`[mail] to=${message.to} subject=${message.subject}`);
    if (this.showBody) console.log(message.text);
  }
}

export class FakeMailer implements Mailer {
  readonly messages: Mail[] = [];

  async send(message: Mail): Promise<void> {
    this.messages.push(message);
  }

  lastFor(to: string): Mail | undefined {
    return [...this.messages].reverse().find((message) => message.to === to);
  }
}

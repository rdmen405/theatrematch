import { Shield } from 'lucide-react';

export default function LegalDisclaimer() {
  return (
    <div className="w-full border-t border-[hsl(var(--border))] bg-[hsl(var(--muted))]/20 px-4 py-6 mt-12">
      <div className="max-w-4xl mx-auto space-y-4 text-xs text-[hsl(var(--muted-foreground))] leading-relaxed">
        <div className="flex items-center gap-2 mb-3">
          <Shield className="w-4 h-4 text-[hsl(var(--theater-gold))]" />
          <span className="font-semibold text-[hsl(var(--foreground))] text-sm">Legal and Privacy Notices</span>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h4 className="font-medium text-[hsl(var(--foreground))]">COPPA Compliance</h4>
            <p>
              TheatreMatch complies with the Children's Online Privacy Protection Act (COPPA). We do not knowingly
              collect personal information from children under 13. If we learn we have collected such information
              without verified parental consent, we will delete it immediately.
            </p>

            <h4 className="font-medium text-[hsl(var(--foreground))]">Users Under 18</h4>
            <p>
              Users ages 13-17 must have a parent or legal guardian provide verified consent. Parents have the right
              to review, delete, and refuse further collection of their child's information at any time.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="font-medium text-[hsl(var(--foreground))]">State Privacy Laws</h4>
            <p>
              <strong>California (CCPA/CPRA):</strong> Right to know, delete, and opt out. We do not sell data.
              Minors under 16 require opt-in parental consent.
            </p>
            <p>
              <strong>DE, CT, CO, VA, UT, IA, IN, TN, MT, FL, TX, OR:</strong> Comprehensive privacy laws with
              minor protections. We apply the strictest standard (parental consent under 18) across all states.
            </p>
            <p>
              <strong>New York:</strong> Child Data Protection Act prohibits targeted advertising to minors.
              TheatreMatch does not serve targeted advertising.
            </p>

            <h4 className="font-medium text-[hsl(var(--foreground))]">Parental Rights</h4>
            <p>
              Contact privacy@theatrematch.com to review, delete, or restrict your child's data, or to close their account.
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-[hsl(var(--border))] text-center">
          <p>
            TheatreMatch connects actors with training programs and auditions. We are not an employer, casting agency,
            or talent agency. All listings are provided by third-party organizations. Verify details directly with them.
          </p>
          <p className="mt-2">
            Copyright {new Date().getFullYear()} TheatreMatch. Terms of Service | Privacy Policy | COPPA Compliance
          </p>
        </div>
      </div>
    </div>
  );
}
